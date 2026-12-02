import { createStackNavigator } from "nitro-ui-navigation";
import { SettingsHeaderBackground } from "@lib/navigation";
import { type ComponentType } from "react";
import Index from "./index";
import Recents from "./recents";
import ImportOPML from "./import-opml";
import Billing from "./billing";
import Personalization from "./personalization";
import Reader from "./reader";
import Advanced from "./advanced";
import Feedback from "./feedback";
const routes = {
  index: Index,
  recents: Recents,
  "import-opml": ImportOPML,
  billing: Billing,
  personalization: Personalization,
  reader: Reader,
  advanced: Advanced,
  feedback: Feedback,
};
const Settings = createStackNavigator<{ [key in keyof typeof routes]: undefined }>();
function withHeader(Component: ComponentType) {
  return function SettingsNativeRoute() {
    return (
      <>
        <Component />
        <SettingsHeaderBackground />
      </>
    );
  };
}
const screens = Object.entries(routes).map(([name, component]) => ({
  name: name as keyof typeof routes,
  component: withHeader(component),
}));
export default function SettingsLayout() {
  return (
    <Settings.Navigator initialRouteName="index" screenOptions={{ headerShown: true, title: "" }}>
      {screens.map((screen) => (
        <Settings.Screen key={screen.name} name={screen.name} component={screen.component} />
      ))}
    </Settings.Navigator>
  );
}
