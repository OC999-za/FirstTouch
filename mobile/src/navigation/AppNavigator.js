import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { StatusBar } from "expo-status-bar";

import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import RankingsScreen from "../screens/RankingsScreen";
import DashboardScreen from "../screens/DashboardScreen";
import TrainingScreen from "../screens/TrainingScreen";
import ProgressScreen from "../screens/ProgressScreen";
import FeedbackScreen from "../screens/FeedbackScreen";
import ProfileScreen from "../screens/ProfileScreen";
import RecommendationsScreen from "../screens/RecommendationsScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import NotificationBell from "../components/NotificationBell";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabNavigator() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        headerTitleStyle: { color: colors.foreground, fontWeight: "bold" },
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.primary,
        // headerRight: () => <NotificationBell />,

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          marginTop: -6, // ← lift the bar out of layout
          marginBottom: 6, // ← now this actually pushes it up
          marginHorizontal: 6, // ← optional: side insets for the float
          borderRadius: 22, // ← optional: rounded corners
          height: 58,
          paddingBottom: 10,
          borderTopWidth: 0, // ← hide the flat top border
          backgroundColor: colors.background,
          borderWidth: 1, // ← optional: outline for the floating look
          borderColor: colors.border,
          // shadows (iOS)
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          // shadow (Android)
          elevation: 8,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Dashboard: focused ? "home" : "home-outline",
            Training: focused ? "barbell" : "barbell-outline",
            Progress: focused ? "trending-up" : "trending-up-outline",
            Feedback: focused ? "chatbubble" : "chatbubble-outline",
            Recommendations: focused ? "star" : "star-outline",
            Profile: focused ? "person" : "person-outline",
          };
          return (
            <Ionicons name={icons[route.name]} size={size} color={color} />
          );
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Training" component={TrainingScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Feedback" component={FeedbackScreen} />
      <Tab.Screen name="Recommendations" component={RecommendationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { currentUser } = useAuth();
  const { colors, isDark } = useTheme();
  const statusBarStyle = isDark ? "light" : "dark";

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.background,
      text: colors.foreground,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <>
      <StatusBar style={statusBarStyle} />
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {currentUser ? (
            <>
              <Stack.Screen name="Main" component={TabNavigator} />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{
                  headerShown: true,
                  headerTitle: "Notifications",
                  headerTitleStyle: { color: colors.foreground, fontWeight: "bold" },
                  headerStyle: {
                    backgroundColor: colors.background,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                  headerTintColor: colors.primary,
                }}
              />
            </>
          ) : (
            <>
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Register" component={RegisterScreen} />
              <Stack.Screen
                name="Rankings"
                component={RankingsScreen}
                options={{
                  headerShown: true,
                  headerTitle: "Public Rankings",
                  headerShown: true,
                  headerTitleStyle: {
                    color: colors.foreground,
                    fontWeight: "bold",
                  },
                  headerStyle: {
                    backgroundColor: colors.background,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                  headerTintColor: colors.primary,
                }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
