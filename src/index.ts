import { setupErrorLogging } from "./errorLogger";
import { initRouteLoader } from "./routeLoader";
import { initDragAndDropWrapper } from "./wrapper";

(function () {
  setupErrorLogging();
  initRouteLoader();
  initDragAndDropWrapper();
})();
