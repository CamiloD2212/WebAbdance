# WebAbdance - Sistema de Gestión y Landing Page

![WebAbdance](https://img.shields.io/badge/Status-En%20Desarrollo-orange) ![.NET](https://img.shields.io/badge/.NET-10.0-purple) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwind-css&logoColor=white) ![GSAP](https://img.shields.io/badge/GSAP-88CE02?logo=greensock&logoColor=white)

## Descripción General
**WebAbdance** es una aplicación web moderna diseñada para la academia de danza "ABDANCE". El proyecto combina una **landing page institucional de alto impacto visual** (diseñada para atraer al público general) con un **sistema de gestión interno** robusto. 

La plataforma permite la visualización de disciplinas, una cartelera de eventos interactiva y la compra directa de entradas, al mismo tiempo que provee paneles de administración privados para gestionar alumnos, profesores, cuotas y asistencias.

---

## 🛠 Arquitectura y Stack Tecnológico

El proyecto ha evolucionado hacia un ecosistema de Microsoft, optimizando tanto el rendimiento del backend como la experiencia inmersiva del frontend.

* **Backend / Framework:** ASP.NET Core Razor Pages (.NET 10).
* **Frontend:** HTML, C# (Sintaxis Razor `.cshtml`), estilizado con Tailwind CSS.
* **Animaciones UI/UX:** GSAP (GreenSock) y ScrollTrigger para animaciones complejas basadas en scroll.

### 🗄 Bases de Datos (Híbrida)
* **SQL (Relacional) -> Supabase:** Enfocada en la integridad referencial para el sistema administrativo. Almacena **Usuarios, Roles, Alumnos, Profesores, Disciplinas, Grupos, Asistencias y Cuotas financieras**.
* **NoSQL -> Firebase (Firestore):** Orientada a alta concurrencia y lecturas rápidas para la landing page. Almacena **Eventos** y **Entradas (Tickets)**.

### 🖼️ Estrategia de Almacenamiento de Imágenes (Optimización de Costos)
Para manejar el contenido multimedia de forma gratuita y eficiente, el sistema implementa un ciclo de vida de dos fases:
1. **Fase Caliente (Firebase Storage):** Las imágenes de eventos recientes o nuevos se almacenan temporalmente aquí para garantizar velocidad de entrega (CDN) durante los picos de alto tráfico (público general accediendo a la web).
2. **Fase Fría (Google Drive):** Una vez finalizado el evento o cuando el administrador lo determine (para liberar cuota de almacenamiento), las imágenes se migran automáticamente a Google Drive, actualizando sus referencias en la base de datos. Esto es ideal para galerías históricas con bajo tráfico recurrente.

---

## 👥 Roles y Funcionalidades del Sistema

### 1. Público General (Usuario Anónimo)
* Navegación inmersiva por la Landing Page.
* Visualización de la cartelera de eventos con cuentas regresivas.
* Compra de entradas directa sin requerir registro previo.

### 2. Administrador
* **Acceso:** Usuario y contraseña personalizados.
* **Gestión Académica y de Usuarios:** Asignación de profesores, definición de horarios y ABM de usuarios.
* **Gestión Financiera:** Visualización de deudas, baja de cuotas (ej. meses inactivos), envío automatizado de comprobantes y estadísticas.
* **Gestión de Eventos:** Creación de eventos, venta manual (envío de email directo), migración de imágenes antiguas y estadísticas de recaudación.

### 3. Profesor
* **Acceso:** DNI como usuario inicial (cambio obligatorio posterior).
* **Funciones:** Toma de asistencia y envío de avisos importantes por correo electrónico a los alumnos.

### 4. Alumno
* **Acceso:** Usuario con formato `PrimerNombreyApellido` y contraseña inicial de DNI.
* **Funciones:** Control de inasistencias, pago de cuotas integradas con **Mercado Pago**, y acceso a códigos QR únicos de las entradas adquiridas.

### 5. Gestor de Entrada
* **Funciones:** Escaneo de códigos QR de las entradas el día del evento y validación de las mismas en tiempo real.

---

## 🚀 Despliegue (Deployment) - Fase Beta
El proyecto está pensado para optimizar recursos manteniendo un rendimiento profesional durante su fase inicial.
* **Bases de Datos:** Supabase (Capa Gratuita SQL) y Firebase (Capa Gratuita NoSQL).
* **Hosting Backend/Frontend (.NET 10):** **Azure App Service (Free Tier)**. Se elige la plataforma nativa de Microsoft para asegurar total compatibilidad con C#, escalando a planes superiores únicamente si la demanda y optimización de la aplicación lo requieren en el futuro.