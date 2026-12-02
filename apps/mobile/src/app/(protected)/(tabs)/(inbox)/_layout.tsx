import { createStackNavigator } from "nitro-ui-navigation";
import { Platform } from "nitro-ui-core";
import { router } from "@lib/navigation";
import InboxRoute from "./index";
import ArticleRoute from "./[article]";
const Inbox = createStackNavigator<{ index: undefined; "[article]": { article: string } }>();
// An inactive retained Inbox can still own Android native Back; dispatch from the actual focused tree.
export default function InboxLayout() {
  return (
    <Inbox.Navigator initialRouteName="index">
      <Inbox.Screen
        name="index"
        component={InboxRoute}
        options={{ headerShown: Platform.OS === "android", title: "My Feeds" }}
      />
      <Inbox.Screen
        name="[article]"
        component={ArticleRoute}
        options={{ headerShown: false, onAndroidBackPress: router.back }}
      />
    </Inbox.Navigator>
  );
}
