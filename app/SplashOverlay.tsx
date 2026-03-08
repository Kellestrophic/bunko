import { Image, StyleSheet, View } from "react-native";

export default function SplashOverlay() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../images/SplashOG.png")}
        style={styles.image}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#ffffff",
    zIndex: 999,
  },
  image: {
    width: "100%",
    height: "100%",
  },
});