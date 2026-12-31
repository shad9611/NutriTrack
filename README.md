# NutriTrack Web (`nutri_web`)

Interfaz web de **NutriTrack**, plataforma para gestión de pacientes, cálculo de requerimientos nutricionales, planes alimenticios, historial de comidas y reportes PDF. Construida con **Next.js 14 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS** y **Radix UI**.

---

## Funcionalidades principales

- **Autenticación:** inicio de sesión, registro, recuperación y restablecimiento de contraseña.
- **Panel principal (`/dashboard`):** resumen operativo para el nutriólogo.
- **Pacientes (`/dashboard/patients`):** alta, edición, consulta y seguimiento clínico.
- **Requerimientos (`/dashboard/requirements`):** cálculo y ajuste de metas nutricionales.
- **Dietas (`/dashboard/diets`):** creación y administración de planes alimenticios.
- **Historial de comidas (`/dashboard/meal-history`):** registro y consulta de ingestas.
- **Reportes (`/dashboard/reports`):** visualización con gráficas (`recharts`) y exportación a PDF (`jspdf` / `jspdf-autotable`).
- **Configuración (`/dashboard/settings`):** perfil, preferencias y tema claro/oscuro.
- **Modo demo opcional:** permite probar la interfaz sin depender de la API usando `NEXT_PUBLIC_DEMO_MODE=true`.

---

## Estructura del proyecto

```text
├── app/
│   ├── login/               # Inicio de sesión
│   ├── register/            # Registro de cuenta
│   ├── forgot-password/     # Solicitud de recuperación
│   ├── reset-password/      # Restablecimiento de contraseña
│   └── dashboard/           # Módulo autenticado
│       ├── diets/
│       ├── meal-history/
│       ├── patients/
│       ├── reports/
│       ├── requirements/
│       └── settings/
├── components/              # Componentes de UI y dashboard (Radix UI / Tailwind)
├── hooks/                   # Hooks personalizados
├── lib/                     # Cliente API, contextos (auth, patients, diets, etc.) y utilidades PDF
├── public/                  # Recursos estáticos
├── next.config.mjs          # Configuración de Next.js
├── vercel.json              # Configuración de build/install para Vercel
└── package.json
```

---

## Requisitos previos

- **Node.js** `20.x` o `22.x`
- **Yarn** `1.22.x` (gestor configurado en `vercel.json`)
- Una instancia en ejecución de la API (`nutri_back`), salvo que uses el modo demo

---

## Variables de entorno

Crea un archivo `.env.local` en la raíz del proyecto:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_DEMO_MODE=false
```

| Variable | Default | Descripción |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api/v1` | URL base versionada de `nutri_back` |
| `NEXT_PUBLIC_DEMO_MODE` | `false` | Activa el modo demostración en el cliente cuando es `"true"` |

> Asegúrate de incluir el origen del frontend (por ejemplo `http://localhost:3000` en desarrollo o el dominio público en producción) en la variable `CORS_ORIGINS` de `nutri_back`.

---

## Desarrollo local

1. **Instalar dependencias:**
   ```bash
   yarn install --frozen-lockfile
   ```

2. **Configurar `.env.local`** apuntando a tu API local (o habilitando modo demo).

3. **Iniciar el servidor de desarrollo:**
   ```bash
   yarn dev
   ```

   La aplicación quedará disponible en `http://localhost:3000`.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `yarn dev` | Inicia el servidor de desarrollo de Next.js |
| `yarn build` | Genera el build optimizado de producción en `.next/` |
| `yarn start` | Sirve el build de producción (`next start`) |
| `yarn lint` | Ejecuta ESLint sobre el proyecto |

---

## Producción

### Despliegue en Vercel (configuración actual)

El archivo `vercel.json` ya define los comandos de instalación y compilación:

```json
{
  "installCommand": "yarn install --frozen-lockfile",
  "buildCommand": "yarn build",
  "framework": "nextjs"
}
```

Pasos para desplegar:

1. Configura `NEXT_PUBLIC_API_URL` (y `NEXT_PUBLIC_DEMO_MODE=false`) en las variables de entorno de Vercel.
2. Verifica que `CORS_ORIGINS` en `nutri_back` incluya el dominio de producción del frontend.
3. Despliega la rama principal; Vercel ejecutará `yarn install --frozen-lockfile` y `yarn build`.

### Ejecución autohospedada (Node.js)

```bash
yarn install --frozen-lockfile
yarn build
yarn start
```

Para publicar detrás de un proxy inverso (por ejemplo, Caddy o Nginx), enruta el tráfico HTTPS al puerto `3000` del proceso `next start` con `NEXT_PUBLIC_API_URL` definido **antes** de ejecutar `yarn build` (las variables `NEXT_PUBLIC_*` se incrustan en tiempo de compilación).

---

## Repositorio relacionado

- Backend API: **`nutri_back`** (NestJS, MySQL, Redis, SeaweedFS, Puppeteer/Chromium).

---

## Licencia

Uso privado.
