from flask import Flask, jsonify, request, render_template
from sqlalchemy import create_engine, text
import os

app = Flask(__name__)

# Configuración de la base de datos
DATABASE_URL = "postgresql://neondb_owner:npg_idWASIQb0R7e@ep-lucky-tree-ah14wp78-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
engine = create_engine(DATABASE_URL)

def get_db_connection():
    """Obtener conexión a la base de datos"""
    return engine.connect()

def build_tree_optimized():
    """Construir árbol jerárquico de forma optimizada (una sola consulta)"""
    with get_db_connection() as conn:
        # Cargar todos los equipos de una vez
        query = text("SELECT * FROM equipos ORDER BY nivel, id")
        result = conn.execute(query)
        
        # Crear diccionarios para acceso rápido
        equipos_dict = {}
        children_dict = {}
        
        for row in result:
            equipo = {
                "id": row.id,
                "parent_id": row.parent_id,
                "denominacion": row.denominacion,
                "denominacion_adicional": row.denominacion_adicional,
                "nro_unidad": row.nro_unidad,
                "nivel": row.nivel,
                "children": []
            }
            equipos_dict[row.id] = equipo
            
            # Organizar por padre
            parent_id = row.parent_id if row.parent_id else None
            if parent_id not in children_dict:
                children_dict[parent_id] = []
            children_dict[parent_id].append(equipo)
        
        # Construir el árbol asignando hijos
        for parent_id, children in children_dict.items():
            if parent_id is not None and parent_id in equipos_dict:
                equipos_dict[parent_id]["children"] = children
        
        # Retornar solo los nodos raíz (sin parent_id)
        return children_dict.get(None, [])

def get_ancestors(equipo_id):
    """Obtener la cadena de ancestros (breadcrumbs) de un equipo"""
    ancestors = []
    current_id = equipo_id
    
    with get_db_connection() as conn:
        while current_id:
            query = text("SELECT * FROM equipos WHERE id = :id")
            result = conn.execute(query, {"id": current_id})
            row = result.fetchone()
            
            if row:
                ancestors.insert(0, {
                    "id": row.id,
                    "denominacion": row.denominacion,
                    "nivel": row.nivel
                })
                current_id = row.parent_id
            else:
                break
    
    return ancestors

# =====================
# RUTAS DEL FRONTEND
# =====================

@app.route('/')
def index():
    """Página principal"""
    return render_template('index.html')

# =====================
# RUTAS DE LA API
# =====================

@app.route('/api/tree')
def api_tree():
    """Devolver el árbol completo en formato jerárquico"""
    try:
        tree = build_tree_optimized()
        return jsonify({
            "success": True,
            "data": tree
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/equipo/<equipo_id>')
def api_equipo(equipo_id):
    """Devolver información completa de un equipo: ancestros, datos, hijos"""
    try:
        with get_db_connection() as conn:
            # Obtener el equipo principal
            query = text("SELECT * FROM equipos WHERE id = :id")
            result = conn.execute(query, {"id": equipo_id})
            equipo_row = result.fetchone()
            
            if not equipo_row:
                return jsonify({
                    "success": False,
                    "error": "Equipo no encontrado"
                }), 404
            
            equipo = {
                "id": equipo_row.id,
                "parent_id": equipo_row.parent_id,
                "denominacion": equipo_row.denominacion,
                "denominacion_adicional": equipo_row.denominacion_adicional,
                "nro_unidad": equipo_row.nro_unidad,
                "nivel": equipo_row.nivel
            }
            
            # Obtener hijos directos
            query_children = text("SELECT * FROM equipos WHERE parent_id = :parent_id ORDER BY id")
            result_children = conn.execute(query_children, {"parent_id": equipo_id})
            children = []
            for row in result_children:
                children.append({
                    "id": row.id,
                    "denominacion": row.denominacion,
                    "nro_unidad": row.nro_unidad,
                    "nivel": row.nivel
                })
            
            # Obtener padre directo
            parent = None
            if equipo_row.parent_id:
                query_parent = text("SELECT * FROM equipos WHERE id = :id")
                result_parent = conn.execute(query_parent, {"id": equipo_row.parent_id})
                parent_row = result_parent.fetchone()
                if parent_row:
                    parent = {
                        "id": parent_row.id,
                        "denominacion": parent_row.denominacion,
                        "nro_unidad": parent_row.nro_unidad,
                        "nivel": parent_row.nivel
                    }
            
            # Obtener ancestros (breadcrumbs)
            ancestors = get_ancestors(equipo_id)
            
            return jsonify({
                "success": True,
                "data": {
                    "equipo": equipo,
                    "children": children,
                    "parent": parent,
                    "ancestors": ancestors
                }
            })
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/search')
def api_search():
    """Búsqueda global por ID, denominación o número de unidad"""
    try:
        query_param = request.args.get('q', '').strip()
        
        if not query_param:
            return jsonify({
                "success": True,
                "data": []
            })
        
        with get_db_connection() as conn:
            # Búsqueda flexible usando ILIKE (case-insensitive)
            search_query = text("""
                SELECT * FROM equipos 
                WHERE 
                    LOWER(id) LIKE LOWER(:query) OR
                    LOWER(denominacion) LIKE LOWER(:query) OR
                    LOWER(nro_unidad) LIKE LOWER(:query)
                ORDER BY nivel, id
                LIMIT 100
            """)
            
            result = conn.execute(search_query, {"query": f"%{query_param}%"})
            equipos = []
            
            for row in result:
                equipos.append({
                    "id": row.id,
                    "parent_id": row.parent_id,
                    "denominacion": row.denominacion,
                    "denominacion_adicional": row.denominacion_adicional,
                    "nro_unidad": row.nro_unidad,
                    "nivel": row.nivel
                })
            
            return jsonify({
                "success": True,
                "data": equipos,
                "count": len(equipos)
            })
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/stats')
def api_stats():
    """Estadísticas generales de la base de datos"""
    try:
        with get_db_connection() as conn:
            # Total de equipos
            result_total = conn.execute(text("SELECT COUNT(*) as total FROM equipos"))
            total = result_total.fetchone().total
            
            # Equipos por nivel
            result_levels = conn.execute(text("""
                SELECT nivel, COUNT(*) as count 
                FROM equipos 
                GROUP BY nivel 
                ORDER BY nivel
            """))
            
            levels = []
            for row in result_levels:
                levels.append({
                    "nivel": row.nivel,
                    "count": row.count
                })
            
            return jsonify({
                "success": True,
                "data": {
                    "total_equipos": total,
                    "equipos_por_nivel": levels
                }
            })
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
