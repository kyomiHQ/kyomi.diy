import { createStackNavigator } from "nitro-ui-navigation";
import ExploreRoute from "./index";
const Explore = createStackNavigator<{ index: undefined }>();
export default function ExploreLayout() {
  return (
    <Explore.Navigator screenOptions={{ headerShown: false }}>
      <Explore.Screen name="index" component={ExploreRoute} />
    </Explore.Navigator>
  );
}
