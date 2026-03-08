import * as Linking from "expo-linking";

export function buildShareLink(collectionId: string) {
  return Linking.createURL("share", {
    queryParams: { id: collectionId },
  });
}
