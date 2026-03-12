import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "SuperX Ecommerce Docs",
  description: "Enterprise-grade e-commerce documentation",
  lastUpdated: true,
  cleanUrls: true,

  locales: {
    root: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      themeConfig: {
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'API Reference', link: '/en/05-api-reference' }
        ],
        sidebar: [
          {
            text: 'Introduction',
            items: [
              { text: 'System Overview', link: '/en/' },
             
            ]
          },
          {
            text: 'User Manuals',
            items: [
              { text: 'Admin Panel', link: '/en/0-ADMIN-PANEL-USER-MANUAL' },
              { text: 'Frontend Store', link: '/en/0-FRONTEND-USER-MANUAL' }
            ]
          },
          {
            text: 'Detailed Specs',
            items: [
                { text: 'Architecture', link: '/en/02-architecture' },
              { text: 'Admin Panel Details', link: '/en/03-admin-panel' },
              { text: 'Frontend Web', link: '/en/04-frontend-web' },
              { text: 'Data Model', link: '/en/06-data-model' },
              { text: 'Auth & Security', link: '/en/07-authentication-and-security' },
              { text: 'Flows & Diagrams', link: '/en/08-flows-and-sequence-diagrams' }
            ]
          },
          {
            text: 'Operations',
            items: [
              { text: 'Deployment', link: '/en/09-deployment-and-environment' },
            
            ]
          }
        ]
      }
    },
    es: {
      label: 'Español',
      lang: 'es',
      link: '/es/',
      themeConfig: {
        nav: [
          { text: 'Inicio', link: '/es/' },
          { text: 'Referencia API', link: '/es/05-referencia-api' }
        ],
        sidebar: [
          {
            text: 'Introducción',
            items: [
              { text: 'Descripción General', link: '/es/' },
             
            ]
          },
          {
            text: 'Manuales de Usuario',
            items: [
              { text: 'Panel de Administración', link: '/es/0-MANUAL-DEL-USUARIO-PANEL-ADMINISTRACION' },
              { text: 'Tienda Frontend', link: '/es/0-MANUAL-DEL-USUARIO-FRONTEND' }
            ]
          },
          {
            text: 'Especificaciones',
            items: [
                { text: 'Arquitectura', link: '/es/02-arquitectura' },
              { text: 'Detalle Panel Admin', link: '/es/03-panel-admin' },
              { text: 'Web Cliente', link: '/es/04-web-cliente' },
              { text: 'Modelo de Datos', link: '/es/06-modelo-datos' },
              { text: 'Autenticación & Seguridad', link: '/es/07-autenticacion-seguridad' },
              { text: 'Flujos & Diagramas', link: '/es/08-flujos-diagramas' }
            ]
          },
          {
            text: 'Operaciones',
            items: [
              { text: 'Despliegue', link: '/es/09-despliegue' }
            ]
          }
        ]
      }
    }
  },

  themeConfig: {
  
   
    search: {
      provider: 'local'
    }
  }
})
