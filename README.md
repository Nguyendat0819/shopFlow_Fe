# ShopFlow Frontend

Angular 19 application scaffolded from the shared project structure of managementEmployeeFe.
This repository contains the application frame and reusable layers only; business screens are
intentionally left for later implementation. Common authentication helpers and UI controls are
provided by the local platform libraries.

## Run locally

1. Make sure the platform library project is available at ../../Code/mfe-platform-libs-no-keycloak
   and that its shared and ui-kit packages have been built to dist.
2. Install dependencies with npm install.
3. Start the development server with npm start.
4. Open the local URL printed by Angular CLI, usually http://localhost:4200.

Use npm run build to create a production build. Set the backend base URL for each environment in
src/environments/environment.ts and src/environments/environment.prod.ts.

## Project structure

- src/app/core: API client, shared models, constants, guards, interceptors, and logging.
- src/app/layout: application shell, header, and sidebar.
- src/app/shared: reusable UI kit module, shared modules, and common pipes.
- src/app/features: feature folders for ShopFlow domains; see [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).
- src/environments: development and production configuration.
- public: static assets copied to the build output.

Feature code should remain inside its own feature folder. Shared code belongs in core or shared only
when it is genuinely reused across features. The feature scaffold and its responsibilities are
documented in [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md). The platform paths are
configured in package.json, angular.json, and tsconfig.json for this workspace location.
