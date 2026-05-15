import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Theme';
import { HText } from '../../components/base/HText';
import { useNotifications, HNotification } from '../../context/NotificationContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';

const TYPE_CONFIG: Record<string, {
    icon: keyof typeof Ionicons.prototype.props.name;
    color: string;
    bg: string;
    label: string;
}> = {
    info:         { icon: 'information-circle', color: '#22d3ee', bg: 'rgba(6, 182, 212, 0.1)',  label: 'Info' },
    warning:      { icon: 'warning',            color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.1)', label: 'Warning' },
    update:       { icon: 'arrow-up-circle',    color: '#34d399', bg: 'rgba(16, 185, 129, 0.1)', label: 'Update' },
    announcement: { icon: 'megaphone',          color: '#a78bfa', bg: 'rgba(139, 92, 246, 0.1)', label: 'Announcement' },
    personal:     { icon: 'chatbubble-ellipses', color: '#f472b6', bg: 'rgba(236, 72, 153, 0.1)', label: 'Personal' },
    celebration:  { icon: 'ribbon',             color: '#facc15', bg: 'rgba(234, 179, 8, 0.1)',   label: 'Celebration' },
    promotion:    { icon: 'pricetag',           color: '#c084fc', bg: 'rgba(168, 85, 247, 0.1)', label: 'Promotion' },
    error:        { icon: 'close-circle',       color: '#f87171', bg: 'rgba(239, 68, 68, 0.1)',  label: 'Error' },
    other:        { icon: 'notifications',      color: '#ffffff', bg: 'rgba(255, 255, 255, 0.05)', label: 'General' },
};

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function NotificationsScreen() {
    const insets = useSafeAreaInsets();
    const { 
        notifications, 
        loading, 
        fetchNotifications, 
        readIds, 
        handleAction, 
        markAllAsRead, 
        unreadCount,
        markAsRead
    } = useNotifications();

    const [selectedNotification, setSelectedNotification] = useState<HNotification | null>(null);

    const isUnread = (id: string) => !readIds.has(id);

    const onNotificationPress = (item: HNotification) => {
        markAsRead(item.id);
        setSelectedNotification(item);
    };

    const renderItem = ({ item }: { item: HNotification }) => {
        const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.other;
        const unread = isUnread(item.id);
        
        return (
            <TouchableOpacity 
                activeOpacity={0.7}
                onPress={() => onNotificationPress(item)}
                style={[styles.notifItem, unread && styles.unreadItem]}
            >
                <View style={[styles.iconBox, { backgroundColor: config.bg }]}>
                    <Ionicons name={config.icon as any} size={22} color={config.color} />
                </View>
                
                <View style={styles.notifContent}>
                    <View style={styles.notifHeader}>
                        <HText variant="caption" bold color={unread ? "#fff" : "rgba(255,255,255,0.7)"} numberOfLines={1} style={styles.notifTitle}>
                            {item.title}
                        </HText>
                        <HText variant="tiny" color="rgba(255,255,255,0.3)">
                            {timeAgo(item.created_at)}
                        </HText>
                    </View>
                    <HText variant="caption" color={unread ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)"} numberOfLines={2}>
                        {item.body}
                    </HText>
                </View>
                
                <View style={styles.statusDotContainer}>
                    {unread && <View style={styles.statusDot} />}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <HText variant="h3" bold color="#fff">Notifications</HText>
                
                <TouchableOpacity 
                    onPress={markAllAsRead} 
                    style={styles.headerAction}
                    disabled={unreadCount === 0}
                >
                    <Ionicons 
                        name="checkmark-done" 
                        size={20} 
                        color={unreadCount > 0 ? Colors.red : "rgba(255,255,255,0.2)"} 
                    />
                </TouchableOpacity>
            </View>

            <FlatList
                data={notifications}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl 
                        refreshing={loading} 
                        onRefresh={fetchNotifications} 
                        tintColor={Colors.red}
                        colors={[Colors.red]}
                    />
                }
                ListEmptyComponent={
                    !loading ? (
                        <View style={styles.emptyContainer}>
                            <View style={styles.emptyIconBox}>
                                <Ionicons name="notifications-off-outline" size={48} color="rgba(255,255,255,0.1)" />
                            </View>
                            <HText variant="body" bold color="rgba(255,255,255,0.3)" style={{ marginTop: 16 }}>
                                ALL CAUGHT UP
                            </HText>
                            <HText variant="caption" color="rgba(255,255,255,0.15)" style={{ marginTop: 4 }}>
                                You have no new notifications
                            </HText>
                        </View>
                    ) : null
                }
            />

            {/* Notification Detail Modal */}
            <Modal
                visible={!!selectedNotification}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedNotification(null)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity 
                        style={StyleSheet.absoluteFill} 
                        activeOpacity={1} 
                        onPress={() => setSelectedNotification(null)} 
                    />
                    <View style={styles.modalContent}>
                        <BlurView tint="dark" intensity={100} style={styles.modalBlur}>
                            {selectedNotification && (
                                <>
                                    <View style={styles.modalHeader}>
                                        <View style={[styles.modalIconBox, { backgroundColor: TYPE_CONFIG[selectedNotification.type]?.bg || TYPE_CONFIG.other.bg }]}>
                                            <Ionicons 
                                                name={(TYPE_CONFIG[selectedNotification.type]?.icon || TYPE_CONFIG.other.icon) as any} 
                                                size={32} 
                                                color={TYPE_CONFIG[selectedNotification.type]?.color || TYPE_CONFIG.other.color} 
                                            />
                                        </View>
                                        <TouchableOpacity 
                                            onPress={() => setSelectedNotification(null)}
                                            style={styles.modalCloseBtn}
                                        >
                                            <Ionicons name="close" size={24} color="#fff" />
                                        </TouchableOpacity>
                                    </View>

                                    <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                                        <HText variant="h3" bold color="#fff" style={styles.modalTitle}>
                                            {selectedNotification.title}
                                        </HText>
                                        <HText variant="tiny" color="rgba(255,255,255,0.4)" style={styles.modalTime}>
                                            {new Date(selectedNotification.created_at).toLocaleString()}
                                        </HText>
                                        <HText variant="body" color="rgba(255,255,255,0.8)" style={styles.modalBody}>
                                            {selectedNotification.body}
                                        </HText>
                                    </ScrollView>

                                    {selectedNotification.action_url && (
                                        <TouchableOpacity 
                                            style={styles.modalActionBtn}
                                            onPress={() => {
                                                handleAction(selectedNotification);
                                                setSelectedNotification(null);
                                            }}
                                        >
                                            <HText variant="body" bold color="#fff">View Action</HText>
                                            <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
                                        </TouchableOpacity>
                                    )}

                                    {!selectedNotification.action_url && (
                                        <TouchableOpacity 
                                            style={[styles.modalActionBtn, { backgroundColor: 'rgba(255,255,255,0.1)' }]}
                                            onPress={() => setSelectedNotification(null)}
                                        >
                                            <HText variant="body" bold color="#fff">Close</HText>
                                        </TouchableOpacity>
                                    )}
                                </>
                            )}
                        </BlurView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    headerAction: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    listContent: {
        paddingVertical: 10,
        flexGrow: 1,
    },
    notifItem: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 16,
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.03)',
    },
    iconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    notifContent: {
        flex: 1,
        marginLeft: 15,
    },
    notifHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    notifTitle: {
        flex: 1,
        marginRight: 10,
    },
    statusDotContainer: {
        width: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.red,
    },
    unreadItem: {
        backgroundColor: 'rgba(255,255,255,0.02)',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyIconBox: {
        width: 100,
        height: 100,
        borderRadius: 30,
        backgroundColor: 'rgba(255,255,255,0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxHeight: '80%',
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    modalBlur: {
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    modalIconBox: {
        width: 64,
        height: 64,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalCloseBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalScroll: {
        marginBottom: 24,
    },
    modalTitle: {
        marginBottom: 8,
    },
    modalTime: {
        marginBottom: 16,
    },
    modalBody: {
        lineHeight: 22,
    },
    modalActionBtn: {
        backgroundColor: Colors.red,
        height: 56,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    }
});
