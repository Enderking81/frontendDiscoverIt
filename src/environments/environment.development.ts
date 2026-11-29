// ambiente de desarrollo (ng serve): reemplaza a environment.ts según angular.json
// la API se pide por ruta relativa y el dev server la redirige al backend (ver proxy.conf.json),
// así la app funciona igual en localhost y cuando se comparte por un túnel
export const environment = {
  production: false,
  apiUrl: '/api'
};
