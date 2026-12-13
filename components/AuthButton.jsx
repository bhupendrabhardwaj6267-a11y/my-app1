import { TouchableOpacity, Text, View, StyleSheet, Image } from 'react-native';

export default function AuthButton({ title, onPress, variant = 'dark', type }) {
  const isPrimary = variant === 'primary';
  
  const renderIcon = () => {
    if (type === 'google') {
      return (
        <Image 
          source={{ uri: 'https://img.icons8.com/color/48/google-logo.png' }} 
          style={{ width: 22, height: 22 }} 
        />
      );
    }
    if (type === 'apple') {
      return (
        <Image 
          source={{ uri: 'https://img.icons8.com/ios-filled/50/ffffff/mac-os.png' }} 
          style={{ width: 22, height: 22 }} 
        />
      );
    }
    if (type === 'facebook') {
      return (
        <View style={styles.fbBox}>
          <Text style={styles.fbText}>f</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[styles.btn, isPrimary ? styles.primary : styles.dark]}>
      {!isPrimary && <View style={styles.iconBox}>{renderIcon()}</View>}
      <Text style={[styles.btnText, isPrimary && styles.primaryText]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { width: '100%', height: 52, borderRadius: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 14 },
  dark: { backgroundColor: '#1E1E1E' },
  primary: { backgroundColor: '#7C3AED', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 15, fontWeight: '500' },
  primaryText: { fontWeight: '700', textAlign: 'center', width: '100%' },
  iconBox: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  fbBox: { width: 22, height: 22, backgroundColor: '#1877F2', borderRadius: 11, alignItems:'center', justifyContent:'center' },
  fbText: { color: 'white', fontSize: 16, fontWeight: 'bold', marginTop: -2 }
});



