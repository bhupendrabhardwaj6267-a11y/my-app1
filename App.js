// FILE: App.js - FINAL FIXED - Profile hamesha rahega + StorySystem juda hua + NavigationBar Fix + INCOMING CALL LISTENER
import { useEffect, useRef, useState } from 'react';
import { View, Image, StatusBar, Animated, Dimensions } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as NavigationBar from 'expo-navigation-bar';
import { SavedProvider } from './src/screens/main/Context/SavedContext';
import { LanguageProvider } from './src/LanguageStore';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AdsProvider } from './src/context/AdsContext';
import { loadProfile, getProfile } from './src/ProfileStore';
import { loadFromPhone as loadFollow } from './src/FollowStore';
import { getIncomingCall } from './src/api';
import OnboardingScreen from './src/screens/OnboardingScreen';
import OnboardingScreen2 from './src/screens/OnboardingScreen2';
import OnboardingScreen3 from './src/screens/OnboardingScreen3';
import LoginScreen from './src/screens/Auth/LoginScreen';
import EmailLoginScreen from './src/screens/Auth/EmailLoginScreen';
import GoogleAccountScreen from './src/screens/Auth/GoogleAccountScreen';
import AnotherAccount from './src/screens/Auth/AnotherAccount';
import PasswordScreen from './src/screens/Auth/PasswordScreen';
import CreateAccountScreen from './src/screens/Auth/CreateAccountScreen';
import TwoFactorScreen from './src/screens/Auth/TwoFactorScreen';
import HomeScreen from './src/screens/main/HomeScreen';
import VerificationSuccessScreen from './src/screens/Auth/VerificationSuccessScreen';
import AppleAccountScreen from './src/screens/Auth/AppleAccountScreeen';
import AppleEmailShareScreen from './src/screens/Auth/AppleEmailShareScreen';
import VerificationFailedModal from './src/screens/Auth/VerificationFailedModal';
import FacebookContinueScreen from './src/screens/Auth/FacebookContinueScreen'
import FacebookPermissionScreen from './src/screens/Auth/FacebookPermissionScreen';
import SignupScreen from './src/screens/Auth/SignupScreen';
import SignupWithEmailScreen from './src/screens/Auth/SignupWithEmailScreen';
import VerifyEmailScreen from './src/screens/Auth/VerifyEmailScreen';
import EmailVerifiedScreen from './src/screens/Auth/EmailVerifiedScreen';
import PhoneSignupScreen from './src/screens/Auth/PhoneSingnupScreen';
import OtpScreen from './src/screens/Auth/OtpScreen';
import PhoneVerified from './src/screens/Auth/PhoneVerified';
import CreatePasswordScreen from './src/screens/Auth/CreatePasswordScreen';
import PasswordStrengthScreen from './src/screens/Auth/PasswordStrengthScreen';
import ConfirmPasswordScreen from './src/screens/Auth/ConfirmPasswordScreen';
import GetToKnowYouScreen from './src/screens/Auth/GetToKnowYouScreen';
import DateOfBirthScreen from './src/screens/Auth/DateOfBirthScreen';
import TermsConditionsScreen from './src/screens/Auth/TermsConditionsScreen';
import SetupProfileScreen from './src/screens/Auth/SetupProfileScreen';
import WelcomeScreen from './src/screens/Auth/WelcomeScreen';
import SeeYouSoonScreen from './src/screens/Auth/SeeYouSoonScreen';
import VideoDetailScreen from './src/screens/main/VideoDetailScreen';
import SendScreen from './src/screens/main/SendScreen';
import AddMessageScreen from './src/screens/main/AddMessageScreen';
import PostCommentsScreen from './src/screens/main/PostCommentsScreen';
import SavedPostsScreen from './src/screens/main/SavedPostsScreen';
import AllSavedPostsScreen from './src/screens/main/AllSavedPostsScreen';
import PostDetailScreen from './src/screens/main/PostDetailsScreen';
import ShortsScreen from './src/screens/Shorts/ShortsScreen';
import SendShorts from './src/screens/Shorts/SendShorts';
import CommentsSheet from './src/screens/Shorts/CommentsSheet';
import UploadScreen from './src/screens/tabs/UploadScreen';
import ShortTrimScreen from './src/screens/tabs/ShortTrimScreen';
import CaptionScreen from './src/screens/tabs/CaptionScreen';
import UploadDetailsScreen from './src/screens/tabs/UploadDetailsScreen';
import AddSoundScreen from './src/screens/tabs/AddSoundScreen';
import TagPeopleScreen from './src/screens/tabs/TagPeopleScreen';
import AddLocationScreen from './src/screens/tabs/AddLocationScreen';
import AddHashtagScreen from './src/screens/tabs/AddHastagScreen';
import PostPreviewScreen from './src/screens/tabs/PostPreviewScreen';
import UploadSuccessScreen from './src/screens/tabs/UplodingSuccessScreen';
import UploadingScreen from './src/screens/tabs/UploadingScreen';
import LongAdjustScreen from './src/screens/tabs/LongAbjustScreen';
import LongCoverScreen from './src/screens/tabs/LongCoverScreen';
import LongPublishScreen from './src/screens/tabs/LongPublishScreen';
import LongDraftScreen from './src/screens/tabs/LongDraftScreen';
import ChatScreen from './src/screens/chat/ChatScreen';
import ChatSearch from './src/screens/chat/ChatSearch';
import ChatDetail from './src/screens/chat/ChatDetail';
import ChatMenu from './src/screens/chat/ChatMenu';
import ChatMedia from './src/screens/chat/ChatMedia';
import ChatTheme from './src/screens/chat/ChatTheme';
import DisappearingMessages from './src/screens/chat/DisappearingMessages';
import DeleteChat from './src/screens/chat/DeleteChat';
import VideoCall from './src/screens/chat/VideoCall';
import AudioCall from './src/screens/chat/AudioCall';
import NewChat from './src/screens/chat/NewChat';
import Profile from './src/screens/Profile/Profile';
import EditProfileScreen from './src/screens/Profile/EditProfileScreen';
import ChangePhoto from './src/screens/Profile/ChangePhoto';
import EditBasicInfo from './src/screens/Profile/EditBasicInfo';
import ChangeCover from './src/screens/Profile/ChangeCover';
import SocialLinks from './src/screens/Profile/SocialLinks';
import Interests from './src/screens/Profile/Interests';
import ReviewChanges from './src/screens/Profile/ReviewChanges';
import ProfileSettings from './src/screens/Profile/ProfileSettings';
import Privacy from './src/screens/Profile/Privacy';
import Notifications from './src/screens/Profile/Notifications';
import Saved from './src/screens/Profile/Saved';
import Archived from './src/screens/Profile/Archived';
import Activity from './src/screens/Profile/Activity';
import UserProfile from './src/screens/Profile/UserProfile';
import LanguageSettings from './src/screens/Profile/LanguageSettings';
import HelpSupport from './src/screens/Profile/HelpSupport';
import AccountSettings from './src/screens/Profile/AccountSettings';
import PrivacySetting from './src/screens/Profile/PrivacySetting';
import PrivacySafety from './src/screens/Profile/PrivacySafety';
import SecuritySettings from './src/screens/Profile/SecuritySettings';
import AppearanceSettings from './src/screens/Profile/AppearanceSettings';
import ChatSettings from './src/screens/Profile/ChatSettings';
import DataStorage from './src/screens/Profile/DataStorage';
import FollowersScreen from './src/screens/Profile/FollowersScreen';
import FollowingScreen from './src/screens/Profile/FollowingScreen';
import FollowRequests from './src/screens/Profile/FollowRequests';
import SentRequests from './src/screens/Profile/SentRequests';
import MutualFollowers from './src/screens/Profile/MutualFollowers';
import AppearanceInfinity from './src/screens/main/AppearanceInfinity';
import DesignSystem from './src/screens/main/DesignSystem';
import HomeNotificationScreen from './src/screens/main/HomeNotificationScreen';
import ReportScreen from './src/screens/main/ReportScreen';
import SearchScreen from './src/screens/main/SearchScreen';
import AdsManagerScreen from './src/screens/main/AdsManagerScreen';
import ArticleFlowScreen from './src/screens/tabs/ArticleFlowScreen';
import TextFlowScreen from './src/screens/tabs/TextFlowScreen';
import PollFlowScreen from './src/screens/tabs/PollFlowScreen';
import ShortStartScreen from './src/screens/tabs/ShortStartScreen';
import EarnRewardsFlow from './src/screens/main/EarnRewardsFlow';
import SavedPostViewer from './src/screens/Profile/SavedPostViewer';
import SearchInChat from './src/screens/chat/SearchInChat';
import UserFollowersScreen from './src/screens/Profile/UserFollowersScreen';
import UserFollowingScreen from './src/screens/Profile/UserFollowingScreen';
import MediaPostFlow from './src/screens/tabs/MediaPostFlow';

const Stack = createNativeStackNavigator();
const { width } = Dimensions.get('window');

// ✅ INCOMING CALL LISTENER - Yahi dusre ke phone pe call pahunchayega
// Har 2 sec me backend se check karega - kya mujhe koi call aaya hai?
// Agar aaya to chahe tu Home pe ho ya Chat pe ho, AudioCall / VideoCall khol dega
function IncomingCallListener({ navigationRef }) {
  const shownRef = useRef('');
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const me = (() => { try { return getProfile(); } catch { return {}; } })();
        const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();
        if (!myUsername) return;
        // Agar main khud hi Call screen pe hu to dobara mat kholo
        const currentRoute = navigationRef.current?.getCurrentRoute?.()?.name || '';
        if (currentRoute === 'AudioCall' || currentRoute === 'VideoCall') return;
        const res = await getIncomingCall(myUsername);
        const call = res?.call;
        if (call?.id && call?.status === 'ringing' && shownRef.current !== String(call.id)) {
          shownRef.current = String(call.id);
          if (call.type === 'video') {
            navigationRef.current?.navigate('VideoCall', { name: call.from, username: call.from, from: call.from, callId: call.id, isIncoming: true, incoming: true });
          } else {
            navigationRef.current?.navigate('AudioCall', { name: call.from, username: call.from, from: call.from, callId: call.id, isIncoming: true, incoming: true });
          }
        }
        if (!call) shownRef.current = '';
      } catch {}
    }, 2000);
    return () => clearInterval(timer);
  }, []);
  return null;
}

function SystemBarFix() {
  const { isDark } = useTheme();
  useEffect(() => {
    (async () => {
      try {
        if (isDark) {
          await NavigationBar.setBackgroundColorAsync('#000000');
          await NavigationBar.setButtonStyleAsync('light');
        } else {
          await NavigationBar.setBackgroundColorAsync('#FFFFFF');
          await NavigationBar.setButtonStyleAsync('dark');
        }
        await NavigationBar.setPositionAsync('absolute');
      } catch (e) {}
    })();
  }, [isDark]);
  return null;
}

function SplashScreen({ navigation }) {
  const [showFinal, setShowFinal] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
    const t1 = setTimeout(() => setShowFinal(true), 1500);
    const t2 = setTimeout(async () => {
      try {
        const p = await loadProfile(true);
        const savedName = p?.name || getProfile()?.name;
        if (savedName && savedName.trim().length > 0) {
          navigation.replace('Home');
        } else {
          navigation.replace('Onboarding');
        }
      } catch (e) {
        navigation.replace('Onboarding');
      }
    }, 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' }}>
      <StatusBar barStyle="light-content" backgroundColor="black" />
      {!showFinal ? (
        <Animated.View style={{ transform: [{ scale: scaleAnim }], opacity: opacityAnim }}>
          <Image source={require('./assets/images/nexo_logo.jpg')} style={{ width: width * 0.50, height: width * 0.50 }} resizeMode="contain" />
        </Animated.View>
      ) : (
        <Image source={require('./assets/images/nexo_final.jpg')} style={{ width: width * 0.950, height: width * 0.800 }} resizeMode="contain" />
      )}
    </View>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const navigationRef = useRef(null);
  useEffect(() => {
    (async () => {
      try { await loadProfile(true); } catch(e){}
      try { await loadFollow(); } catch(e){}
      setIsReady(true);
    })();
  }, []);

  if (!isReady) {
    return <View style={{ flex: 1, backgroundColor: 'black' }} />;
  }

  return (
    <ThemeProvider>
      <SystemBarFix />
      <AdsProvider>
        <LanguageProvider>
          <SavedProvider>
            <NavigationContainer ref={navigationRef}>
              <IncomingCallListener navigationRef={navigationRef} />
              <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Onboarding2" component={OnboardingScreen2} options={{ headerShown: false }} />
                <Stack.Screen name="Onboarding3" component={OnboardingScreen3} options={{ headerShown: false }} />
                <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
                <Stack.Screen name="EmailLogin" component={EmailLoginScreen} options={{ headerShown: false }} />
                <Stack.Screen name="GoogleAccount" component={GoogleAccountScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AnotherAccount" component={AnotherAccount} options={{ headerShown: false }} />
                <Stack.Screen name="PasswordScreen" component={PasswordScreen} options={{ headerShown: false }} />
                <Stack.Screen name="CreateAccount" component={CreateAccountScreen} options={{ headerShown: false }} />
                <Stack.Screen name="TwoFactor" component={TwoFactorScreen} options={{ headerShown: false }} />
                <Stack.Screen name="VerificationSuccessScreen" component={VerificationSuccessScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AppleAccount" component={AppleAccountScreen} options={{ headerShown: false }} />
                <Stack.Screen name="FacebookLogin" component={FacebookContinueScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AppleEmail" component={AppleEmailShareScreen} options={{ headerShown: false }} />
                <Stack.Screen name="FacebookPermission" component={FacebookPermissionScreen} options={{ headerShown: false }} />
                <Stack.Screen name="VerificationFailedModal" component={VerificationFailedModal} options={{ headerShown: false, presentation: 'modal' }} />
                <Stack.Screen name="Signup" component={SignupScreen} options={{ headerShown: false }} />
                <Stack.Screen name="SignupWithEmail" component={SignupWithEmailScreen} options={{ headerShown: false }} />
                <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} options={{ headerShown: false }} />
                <Stack.Screen name="EmailVerified" component={EmailVerifiedScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PhoneSignup" component={PhoneSignupScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Otp" component={OtpScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PhoneVerified" component={PhoneVerified} options={{ headerShown: false }} />
                <Stack.Screen name="CreatePassword" component={CreatePasswordScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PasswordStrength" component={PasswordStrengthScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ConfirmPassword" component={ConfirmPasswordScreen} options={{ headerShown: false }} />
                <Stack.Screen name="GetToKnowYou" component={GetToKnowYouScreen} options={{ headerShown: false }} />
                <Stack.Screen name="DateOfBirth" component={DateOfBirthScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Terms" component={TermsConditionsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="SetupProfile" component={SetupProfileScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
                <Stack.Screen name="SeeYouSoon" component={SeeYouSoonScreen} options={{ headerShown: false }} />
                <Stack.Screen name="VideoDetail" component={VideoDetailScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Send" component={SendScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AddMessage" component={AddMessageScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PostComments" component={PostCommentsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="SavedPosts" component={SavedPostsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AllSavedPosts" component={AllSavedPostsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Shorts" component={ShortsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="SendShorts" component={SendShorts} options={{ headerShown: false }} />
                <Stack.Screen name="CommentsSheets" component={CommentsSheet} options={{ headerShadowVisible: false }} />
                <Stack.Screen name="Upload" component={UploadScreen} options={{ headerShown: false }} />
                <Stack.Screen name="NewPost" component={UploadScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ShortTrimScreen" component={ShortTrimScreen} options={{ headerShown: false }} />
                <Stack.Screen name="CaptionScreen" component={CaptionScreen} options={{ headerShown: false }} />
                <Stack.Screen name="UploadDetailsScreen" component={UploadDetailsScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AddSound" component={AddSoundScreen} options={{ headerShown: false }} />
                <Stack.Screen name="TagPeople" component={TagPeopleScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AddLocation" component={AddLocationScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AddHashtag" component={AddHashtagScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PostPreview" component={PostPreviewScreen} options={{ headerShown: false }} />
                <Stack.Screen name="UploadSuccess" component={UploadSuccessScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Uploading" component={UploadingScreen} options={{ headerShown: false }} />
                <Stack.Screen name="LongAdjust" component={LongAdjustScreen} options={{ headerShown: false }} />
                <Stack.Screen name="LongCover" component={LongCoverScreen} options={{ headerShown: false }} />
                <Stack.Screen name="LongPublishScreen" component={LongPublishScreen} options={{ headerShown: false }} />
                <Stack.Screen name="LongDraftScreen" component={LongDraftScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ChatScreen" component={ChatScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ChatSearch" component={ChatSearch} options={{ headerShown: false }} />
                <Stack.Screen name="ChatDetail" component={ChatDetail} options={{ headerShown: false }} />
                <Stack.Screen name="ChatMenu" component={ChatMenu} options={{ headerShown: false }} />
                <Stack.Screen name="ChatMedia" component={ChatMedia} options={{ headerShown: false }} />
                <Stack.Screen name="ChatTheme" component={ChatTheme} options={{ headerShown: false }} />
                <Stack.Screen name="DisappearingMessages" component={DisappearingMessages} options={{ headerShown: false }} />
                <Stack.Screen name="DeleteChat" component={DeleteChat} options={{ headerShown: false }} />
                <Stack.Screen name="VideoCall" component={VideoCall} options={{ headerShown: false }} />
                <Stack.Screen name="AudioCall" component={AudioCall} options={{ headerShown: false }} />
                <Stack.Screen name="NewChat" component={NewChat} options={{ headerShown: false }} />
                <Stack.Screen name="Profile" component={Profile} options={{ headerShown: false }} />
                <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ChangePhoto" component={ChangePhoto} options={{ headerShown: false }} />
                <Stack.Screen name="EditBasicInfo" component={EditBasicInfo} options={{ headerShown: false }} />
                <Stack.Screen name="ChangeCover" component={ChangeCover} options={{ headerShown: false }} />
                <Stack.Screen name="SocialLinks" component={SocialLinks} options={{ headerShown: false }} />
                <Stack.Screen name="Interests" component={Interests} options={{ headerShown: false }} />
                <Stack.Screen name="ReviewChanges" component={ReviewChanges} options={{ headerShown: false }} />
                <Stack.Screen name="ProfileSettings" component={ProfileSettings} options={{ headerShown: false }} />
                <Stack.Screen name="Privacy" component={Privacy} options={{ headerShown: false }} />
                <Stack.Screen name="Notifications" component={Notifications} options={{ headerShown: false }} />
                <Stack.Screen name="Saved" component={Saved} options={{ headerShown: false }} />
                <Stack.Screen name="Archived" component={Archived} options={{ headerShown: false }} />
                <Stack.Screen name="Activity" component={Activity} options={{ headerShown: false }} />
                <Stack.Screen name="UserProfile" component={UserProfile} options={{ headerShown: false }} />
                <Stack.Screen name="LanguageSettings" component={LanguageSettings} options={{ headerShown: false }} />
                <Stack.Screen name="HelpSupport" component={HelpSupport} options={{ headerShown: false }} />
                <Stack.Screen name="AccountSettings" component={AccountSettings} options={{ headerShown: false }} />
                <Stack.Screen name="PrivacySetting" component={PrivacySetting} options={{ headerShown: false }} />
                <Stack.Screen name="PrivacySafety" component={PrivacySafety} options={{ headerShown: false }} />
                <Stack.Screen name="SecuritySettings" component={SecuritySettings} options={{ headerShown: false }} />
                <Stack.Screen name="AppearanceSettings" component={AppearanceSettings} options={{ headerShown: false }} />
                <Stack.Screen name="ChatSettings" component={ChatSettings} options={{ headerShown: false }} />
                <Stack.Screen name="DataStorage" component={DataStorage} options={{ headerShown: false }} />
                <Stack.Screen name="FollowersScreen" component={FollowersScreen} options={{ headerShown: false }} />
                <Stack.Screen name="FollowingScreen" component={FollowingScreen} options={{ headerShown: false }} />
                <Stack.Screen name="FollowRequests" component={FollowRequests} options={{ headerShown: false }} />
                <Stack.Screen name="SentRequests" component={SentRequests} options={{ headerShown: false }} />
                <Stack.Screen name="MutualFollowers" component={MutualFollowers} options={{ headerShown: false }} />
                <Stack.Screen name="AppearanceInfinity" component={AppearanceInfinity} options={{ headerShown: false }} />
                <Stack.Screen name="DesignSystem" component={DesignSystem} options={{ headerShown: false }} />
                <Stack.Screen name="HomeNotification" component={HomeNotificationScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Report" component={ReportScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
                <Stack.Screen name="AdsManager" component={AdsManagerScreen} options={{ headerShown: false }} />
                <Stack.Screen name="MediaPostFlow" component={MediaPostFlow} options={{ headerShown: false }} />
                <Stack.Screen name="ArticleFlow" component={ArticleFlowScreen} options={{ headerShown: false }} />
                <Stack.Screen name="TextFlow" component={TextFlowScreen} options={{ headerShown: false }} />
                <Stack.Screen name="PollFlow" component={PollFlowScreen} options={{ headerShown: false }} />
                <Stack.Screen name="ShortStartScreen" component={ShortStartScreen} options={{ headerShown: false }} />
                <Stack.Screen name="EarnRewards" component={EarnRewardsFlow} options={{ headerShown: false }} />
                <Stack.Screen name="SavedPostViewer" component={SavedPostViewer} options={{ headerShown: false }} />
                <Stack.Screen name="SearchInChat" component={SearchInChat} options={{ headerShown: false }} />
                <Stack.Screen name="UserFollowers" component={UserFollowersScreen} options={{ headerShown: false }} />
                <Stack.Screen name="UserFollowing" component={UserFollowingScreen} options={{ headerShown: false }} />
            </Stack.Navigator>
            </NavigationContainer>
          </SavedProvider>
        </LanguageProvider>
      </AdsProvider>
    </ThemeProvider>
  );
}