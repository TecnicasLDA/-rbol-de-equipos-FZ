# 🏭 Árbol de Equipos Industriales

Aplicación web profesional para visualizar y navegar una estructura jerárquica de más de 4000 equipos industriales.

## ✨ Características

- **📊 Vista de Explorador Jerárquico**: Navegación tipo carpetas de Windows con 7 niveles de profundidad
- **🎯 Vista de Nodo Contextual**: Visualización de equipos en su contexto (padre, hermanos, hijos)
- **🔍 Búsqueda Inteligente**: Búsqueda en tiempo real por ID, denominación o número de unidad
- **🍞 Breadcrumbs**: Navegación contextual mostrando la ruta completa del equipo
- **📱 Interfaz Responsiva**: Diseño minimalista y profesional con Tailwind CSS
- **⚡ Rendimiento**: Optimizado para manejar +4000 equipos sin problemas

## 🗂️ Estructura del Proyecto

```
Arbol de equipos DB/
├── app.py                    # Backend Flask con API REST
├── import_excel.py           # Script de ingesta de datos desde Excel
├── requirements.txt          # Dependencias de Python
├── .env.example             # Ejemplo de variables de entorno
├── .gitignore               # Archivos a ignorar por Git
├── Árbol.xlsx               # Archivo Excel con los datos (NO INCLUIDO)
├── templates/
│   └── index.html           # Plantilla HTML principal
└── static/
    └── app.js               # Lógica JavaScript del frontend
```

## 🚀 Instalación y Configuración

### 1. Requisitos Previos

- Python 3.8 o superior
- Cuenta en [Neon.tech](https://neon.tech) (PostgreSQL serverless)
- Archivo Excel con la estructura de equipos

### 2. Clonar y Configurar el Entorno

```powershell
# Crear entorno virtual
python -m venv venv

# Activar entorno virtual (Windows)
.\venv\Scripts\Activate

# Instalar dependencias
pip install -r requirements.txt
```

### 3. Configurar Variables de Entorno

Copia el archivo `.env.example` a `.env` y actualiza con tus credenciales:

```powershell
Copy-Item .env.example .env
```

Edita el archivo `.env` con tus datos de conexión a Neon:

```
DATABASE_URL=postgresql://tu_usuario:tu_password@tu_host.neon.tech/tu_database?sslmode=require
FLASK_ENV=development
FLASK_DEBUG=True
```

### 4. Estructura de la Base de Datos

La tabla `equipos` se crea automáticamente con el siguiente esquema:

```sql
CREATE TABLE equipos (
    id TEXT PRIMARY KEY,                  -- ID del equipo (Nro Principal)
    parent_id TEXT,                       -- ID del equipo padre
    denominacion TEXT,                    -- Nombre del equipo
    denominacion_adicional TEXT,          -- Descripción adicional
    nro_unidad TEXT,                      -- Código de unidad (ej: TKS0001)
    nivel INTEGER                         -- Nivel jerárquico (1-7)
);
```

### 5. Importar Datos desde Excel

Asegúrate de que tu archivo Excel (`Árbol.xlsx`) tenga la siguiente estructura:

- **Columnas A-G**: Jerarquía de equipos (7 niveles)
- **Columna H**: Nro principal (ID único)
- **Columna I**: Denominación
- **Columna J**: Denominación adicional
- **Columna K**: Nro unidad

Ejecuta el script de importación:

```powershell
python import_excel.py
```

Esto cargará todos los equipos en la base de datos de Neon.

## 🎮 Ejecutar la Aplicación

```powershell
python app.py
```

La aplicación estará disponible en: **http://localhost:5000**

## 📚 Uso de la Aplicación

### Navegación por Explorador

1. Usa el **sidebar izquierdo** para navegar por la jerarquía de equipos
2. Haz clic en los íconos `>` para expandir/contraer niveles
3. Haz clic en un equipo para ver sus detalles

### Vista de Nodo

1. Selecciona un equipo desde el explorador o búsqueda
2. Se muestra automáticamente en la **Vista de Nodo**
3. Verás:
   - **Breadcrumbs**: Ruta completa del equipo
   - **Canvas Visual**: Padre arriba, equipo actual en el centro, hijos abajo
   - **Panel de Detalles**: Información técnica completa

### Búsqueda

1. Usa la **barra de búsqueda** en el header
2. Escribe cualquier término (ID, nombre, código)
3. Los resultados aparecen en tiempo real
4. Haz clic en un resultado para saltar directamente al equipo

### Niveles de Jerarquía

- **Nivel 1** 🏢: Planta/Instalación
- **Nivel 2** 🗂️: Sector/Área
- **Nivel 3** 📊: Sistema
- **Nivel 4** ⚙️: Subsistema
- **Nivel 5** 🔧: Equipo
- **Nivel 6** 🔩: Componente
- **Nivel 7** 🔨: Subcomponente

## 🔌 API REST

### Endpoints Disponibles

#### `GET /api/tree`
Devuelve el árbol completo en formato jerárquico JSON.

**Respuesta:**
```json
{
  "success": true,
  "data": [
    {
      "id": "001",
      "denominacion": "Planta Principal",
      "nivel": 1,
      "children": [...]
    }
  ]
}
```

#### `GET /api/equipo/<id>`
Devuelve información completa de un equipo específico.

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "equipo": {...},
    "parent": {...},
    "children": [...],
    "ancestors": [...]
  }
}
```

#### `GET /api/search?q=<término>`
Búsqueda global de equipos.

**Respuesta:**
```json
{
  "success": true,
  "data": [...],
  "count": 15
}
```

#### `GET /api/stats`
Estadísticas de la base de datos.

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "total_equipos": 4523,
    "equipos_por_nivel": [...]
  }
}
```

## 🛠️ Tecnologías Utilizadas

### Backend
- **Flask**: Framework web ligero de Python
- **SQLAlchemy**: ORM para interacción con PostgreSQL
- **Pandas**: Procesamiento de datos Excel
- **PostgreSQL (Neon)**: Base de datos serverless

### Frontend
- **HTML5/CSS3**: Estructura y estilos
- **Tailwind CSS**: Framework CSS utilitario
- **JavaScript (Vanilla)**: Lógica de interacción
- **Font Awesome**: Iconos profesionales

## 📝 Actualización de Datos

Para actualizar los datos mensualmente:

1. Reemplaza el archivo `Árbol.xlsx` con la nueva versión
2. Ejecuta el script de importación:
   ```powershell
   python import_excel.py
   ```
3. El script hace un `TRUNCATE` y recarga todos los datos

## 🐛 Solución de Problemas

### Error de conexión a la base de datos
- Verifica que tu `DATABASE_URL` en `.env` sea correcta
- Asegúrate de que la conexión a Neon esté activa

### La página no carga los equipos
- Verifica que hayas ejecutado `import_excel.py` primero
- Revisa la consola del navegador para errores JavaScript
- Comprueba que Flask esté ejecutándose sin errores

### Problemas con el Excel
- Asegúrate de que el archivo tenga el nombre correcto: `Árbol.xlsx`
- Verifica que las columnas estén en el orden esperado
- Revisa que no haya filas vacías al inicio

## 📄 Licencia

Este proyecto es de uso interno. Todos los derechos reservados.

## 👨‍💻 Autor

Desarrollado para la gestión de activos industriales.

## 🔄 Próximas Mejoras

- [ ] Exportación de datos a PDF
- [ ] Filtros avanzados por nivel
- [ ] Modo oscuro
- [ ] Autenticación de usuarios
- [ ] Historial de cambios
- [ ] Dashboard con gráficos estadísticos
- [ ] API REST documentada con Swagger
