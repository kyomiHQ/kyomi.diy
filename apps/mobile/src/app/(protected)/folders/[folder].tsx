import { Stack, useLocalSearchParams } from "@lib/navigation";
import { FolderScreen } from "@modules/feeds/folder-screen";
export default function FolderRoute() {
  const { folder } = useLocalSearchParams<{ folder: string }>();
  return (
    <>
      <Stack.Screen
        options={{ headerBackButtonDisplayMode: "minimal", headerShadowVisible: false }}
      />
      <FolderScreen folderId={folder} />
    </>
  );
}
