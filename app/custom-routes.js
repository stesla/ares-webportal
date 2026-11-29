export default function setupCustomRoutes(router) {
  // Define your own custom routes here, just as you would in router.js but using 'router' instead of 'this'.
  // For example:
  // router.route('yourroute');

  // IC Calendar plugin
  router.route('ic-calendar', { path: '/ic-calendar' });
  // Henshin
  router.route('henshin');
  // Collectibles
  router.route('collectibles');
  // Scene Tracker
  router.route('scene-activity');
}