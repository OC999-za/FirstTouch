import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Card, CardTitle, CardDescription, SectionTitle } from "../components/ui";
import { notificationApi } from "../api/notificationApi";
import PitchBackground from "../components/PitchBackground";

const TYPE_ICON = {
  TRAINING_RECOMMENDATION: "barbell-outline",
  MESSAGE_RECEIVED: "chatbubble-outline",
  TRANSFER_REQUEST: "swap-horizontal-outline",
  TRANSFER_APPROVED: "swap-horizontal-outline",
  TRANSFER_REJECTED: "swap-horizontal-outline",
  CLEARANCE_UPLOADED: "document-text-outline",
  PLAYER_INTEREST: "star-outline",
};

function formatTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString();
}

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const { token } = useAuth();
  const { colors } = useTheme();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    const res = await notificationApi.getNotifications(token, 30, 0);
    if (res?.success) setNotifications(res.notifications || []);
    setLoading(false);
    setRefreshing(false);
  }, [token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications();
  }, [fetchNotifications]);

  const markAllRead = async () => {
    await notificationApi.markAllAsRead(token);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handlePress = async (item) => {
    if (!item.isRead) {
      await notificationApi.markAsRead(item.NotificationID, token);
      setNotifications((prev) =>
        prev.map((n) =>
          n.NotificationID === item.NotificationID ? { ...n, isRead: true } : n
        )
      );
    }
    if (item.type === "TRAINING_RECOMMENDATION") {
      navigation.navigate("Main", { screen: "Training" });
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <PitchBackground>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <SectionTitle style={{ marginBottom: 0 }}>Notifications</SectionTitle>
            {unreadCount > 0 && (
              <TouchableOpacity onPress={markAllRead}>
                <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>
                  Mark all read
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {notifications.length === 0 ? (
            <Card>
              <Text style={{ color: colors.mutedForeground, textAlign: "center" }}>
                No notifications yet.
              </Text>
            </Card>
          ) : (
            notifications.map((item) => (
              <TouchableOpacity
                key={item.NotificationID}
                onPress={() => handlePress(item)}
                activeOpacity={0.8}
              >
                <Card
                  style={{
                    borderColor: item.isRead ? colors.border : colors.primary,
                    backgroundColor: item.isRead ? colors.card : colors.card,
                  }}
                >
                  <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                    <Ionicons
                      name={TYPE_ICON[item.type] || "notifications-outline"}
                      size={20}
                      color={colors.primary}
                      style={{ marginTop: 2 }}
                    />
                    <View style={{ flex: 1 }}>
                      <CardTitle>{item.title}</CardTitle>
                      {item.message && <CardDescription>{item.message}</CardDescription>}
                      <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 6 }}>
                        {formatTime(item.createdAt)}
                      </Text>
                    </View>
                    {!item.isRead && (
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: colors.primary,
                          marginTop: 6,
                        }}
                      />
                    )}
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </PitchBackground>
  );
}
