import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";
import type { ApiMatch } from "@/services/api";
import { sportColor, sportLabel } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function getMatchCoordinates(match: ApiMatch, index: number): { latitude: number; longitude: number } {
  const riyadhLat = 24.7136;
  const riyadhLng = 46.6753;
  const offsetLat = Math.sin(index * 2.3 + 1.1) * 0.04;
  const offsetLng = Math.cos(index * 1.7 + 0.8) * 0.06;
  return { latitude: riyadhLat + offsetLat, longitude: riyadhLng + offsetLng };
}

export function MatchMapView({
  matches,
  onMatchPress,
}: {
  matches: ApiMatch[];
  onMatchPress: (item: ApiMatch) => void;
}) {
  const colors = useColors();
  const region = {
    latitude: 24.7136,
    longitude: 46.6753,
    latitudeDelta: 0.12,
    longitudeDelta: 0.12,
  };

  return (
    <MapView style={styles.map} initialRegion={region} showsUserLocation={false}>
      {matches.map((match, index) => {
        const coord = getMatchCoordinates(match, index);
        const sc = sportColor(match.sport, colors);
        const filled = match.playerCount ?? 0;
        const remaining = match.maxPlayers - filled;
        const isFull = filled >= match.maxPlayers;

        return (
          <Marker key={match.id} coordinate={coord} pinColor={sc}>
            <View style={[styles.markerPin, { backgroundColor: sc }]}>
              <Text style={styles.markerEmoji}>
                {match.sport === "football" ? "⚽" : match.sport === "padel" ? "🏓" : "🎾"}
              </Text>
            </View>
            <Callout onPress={() => onMatchPress(match)} style={styles.calloutWrapper}>
              <View style={[styles.calloutCard, { backgroundColor: colors.surface }]}>
                <View style={[styles.calloutHeader, { backgroundColor: sc + "18" }]}>
                  <Text style={[styles.calloutSport, { color: sc }]}>{sportLabel(match.sport)}</Text>
                  <Text style={[styles.calloutTime, { color: colors.onSurfaceVariant }]}>{match.time}</Text>
                </View>
                <Text style={[styles.calloutTitle, { color: colors.onSurface }]} numberOfLines={2}>
                  {match.title}
                </Text>
                <Text style={[styles.calloutVenue, { color: colors.mutedForeground }]} numberOfLines={1}>
                  📍 {match.venue}
                </Text>
                <View style={styles.calloutRow}>
                  <Text style={[styles.calloutCost, { color: colors.onSurface }]}>
                    {match.cost} ر.س
                  </Text>
                  <View style={[styles.calloutSpots, { backgroundColor: isFull ? colors.destructive + "18" : colors.success + "18" }]}>
                    <Text style={[styles.calloutSpotsText, { color: isFull ? colors.destructive : colors.success }]}>
                      {isFull ? "مكتملة" : `${remaining} متبقي`}
                    </Text>
                  </View>
                </View>
                <View style={[styles.calloutBtn, { backgroundColor: sc }]}>
                  <Text style={styles.calloutBtnText}>عرض التفاصيل</Text>
                </View>
              </View>
            </Callout>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  markerPin: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "rgba(0,0,0,0.6)",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  markerEmoji: { fontSize: 16 },
  calloutWrapper: { width: 200 },
  calloutCard: {
    borderRadius: 16,
    overflow: "hidden",
    gap: 6,
    padding: 0,
    shadowColor: "rgba(0,0,0,0.6)",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  calloutHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  calloutSport: { fontSize: 12, fontFamily: "Cairo_700Bold" },
  calloutTime: { fontSize: 11, fontFamily: "Cairo_400Regular" },
  calloutTitle: { fontSize: 13, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 20, paddingHorizontal: 12 },
  calloutVenue: { fontSize: 11, fontFamily: "Cairo_400Regular", textAlign: "right", paddingHorizontal: 12 },
  calloutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  calloutCost: { fontSize: 14, fontFamily: "Cairo_700Bold" },
  calloutSpots: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  calloutSpotsText: { fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  calloutBtn: {
    margin: 10,
    marginTop: 6,
    borderRadius: 20,
    paddingVertical: 8,
    alignItems: "center",
  },
  calloutBtnText: { color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 13 },
});
