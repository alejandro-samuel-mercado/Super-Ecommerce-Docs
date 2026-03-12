# Super E-commerce Documentation

Professional documentation for the Super E-commerce system, built with [VitePress](https://vitepress.dev/).

## 🌐 Multi-language Support
This project features documentation in multiple languages:
- **English**: `/en/`
- **Spanish**: `/es/`

*The root URL automatically redirects users based on their browser's language settings.*

## 📂 Project Structure

```text
Super-Ecommerce-Docs/
├── docs/
│   ├── .vitepress/        # VitePress configuration and theme
│   ├── en/                # English documentation
│   ├── es/                # Spanish documentation
│   ├── public/            # Static assets
│   └── index.md           # Entry redirection logic
├── package.json           # Scripts and dependencies
└── README.md              # Project overview
```

## 🛠️ Development

### Prerequisites
- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)

### Installation
```bash
npm install
```

### Commands
| Command | Description |
|---------|-------------|
| `npm run docs:dev` | Start the development server |
| `npm run docs:build` | Build for production |
| `npm run docs:preview` | Preview the local build |

## 🚀 Content Overview

- **Manuals**: Non-technical guides for Clients and Admin Staff.
- **Reference**: Technical API documentation.
- **Ops**: Deployment, Environment, and Security guides.

## 📄 License
Internal use only.
