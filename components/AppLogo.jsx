import React from "react";
import {
  View,
  Image,
  useWindowDimensions,
} from "react-native";

export default function Logo({
  width,
}) {
  const { width: screenWidth } = useWindowDimensions();

  // Responsive logo width
  const responsiveWidth =
    width ??
    (screenWidth < 600
      ? screenWidth * 0.55       // Mobile
      : screenWidth < 1024
      ? screenWidth * 0.35       // Tablet
      : screenWidth * 0.22);     // Desktop

  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={require("../assets/images/nexo_logo.jpg")}
        resizeMode="contain"
        style={{
          width: responsiveWidth,
          aspectRatio: 1024 / 1536,
        }}
      />
    </View>
  );
}


