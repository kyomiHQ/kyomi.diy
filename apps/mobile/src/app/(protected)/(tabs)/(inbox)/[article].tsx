import { useLocalSearchParams } from "@lib/navigation";
import { ReaderScreen } from "@/modules/reader/screen";

export default function ArticleRoute() {
  const { article } = useLocalSearchParams<{ article: string }>();
  return <ReaderScreen articleId={article} />;
}
