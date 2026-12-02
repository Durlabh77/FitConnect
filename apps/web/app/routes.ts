import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('gyms', 'routes/gyms.tsx'),
  route('gyms/compare', 'routes/compare.tsx'),
  route('gyms/:id', 'routes/gym-details.tsx'),
  route('trainers', 'routes/trainers.tsx'),
  route('dietitians', 'routes/dietitians.tsx'),
  route('professionals/:id', 'routes/professional-details.tsx'),
  route('resources', 'routes/resources.tsx'),
  route('resources/:slug', 'routes/resource-details.tsx'),
  route(':info', 'routes/information.tsx'),
  route('login', 'routes/login.tsx'),
  route('register', 'routes/register.tsx'),
  route('dev/diagnostics', 'routes/status.tsx'),
  route('resources/system-status', 'routes/system-status.ts'),
  route('resources/discovery', 'routes/discovery-resource.ts'),
  route('resources/maps-config', 'routes/maps-config.ts'),
] satisfies RouteConfig;
