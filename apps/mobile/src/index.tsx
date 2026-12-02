// Public manual-window equivalent of registerApp, adding the existing startup splash hold.
import { Application, ViewController, Window, renderRoot } from "nitro-ui-renderer";
import { App } from "./App";
Application.registerRoot((scene) => {
  const controller = new ViewController();
  let window: Window | undefined;
  renderRoot(<App onReady={() => window?.hideSplashScreen()} />, controller);
  window = new Window(scene, controller);
  window.showSplashScreen("SplashScreen");
  return window;
});
