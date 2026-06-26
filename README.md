# Boveda

Boveda es una aplicacion integral para la administracion de finanzas personales.

## Caracteristicas
- **Dashboard:** Visualiza tu patrimonio, disponible, ahorro, deudas, prestamos y balance mensual de un solo vistazo.
- **Movimientos:** Registra ingresos, gastos y transferencias de forma rapida y categorizada.
- **Presupuestos:** Establece limites por categoria y controla tus gastos mensuales.
- **Cajitas (Ahorro):** Crea metas de ahorro (cajitas) y asignales fondos.
- **Tarjetas:** Administra tus tarjetas de credito, controla las fechas de corte y de pago.
- **Prestamos:** Registra prestamos otorgados y recibidos, y visualiza el balance pendiente.
- **Estadisticas y Reportes:** Analiza tus gastos y evolución con graficas detalladas.

## Requisitos
- Node.js (v18+)
- PostgreSQL

## Instalacion y Ejecucion

1. Clona el repositorio e instala las dependencias:
   ```bash
   npm install
   ```

2. Configura las variables de entorno. Copia el archivo `.env.production.example` a `.env` o `.env.local` y asegurate de cambiar todas las contraseñas y llaves de seguridad.

3. Sincroniza la base de datos (asegurate de tener tu servidor Postgres corriendo y configurado en tu `.env`):
   ```bash
   npx prisma migrate dev
   ```
   
4. Puedes ejecutar los scripts de seed para poblar datos iniciales o crear un usuario administrador:
   ```bash
   npm run seed
   ```
   *Nota: Recuerda cambiar las contraseñas generadas por el seed antes de pasar a produccion.*

5. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Produccion
Se incluye un archivo `docker-compose.yml` para facilitar el despliegue con contenedores. Ajusta tus variables de entorno en `.env.production` y ejecuta:
```bash
docker-compose --env-file .env.production up -d
```
