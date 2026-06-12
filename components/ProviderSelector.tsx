import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HText } from './base/HText';
import { Colors, R } from '../constants/Theme';

interface ProviderInfo {
    active: boolean;
    mode: 'direct' | 'proxy';
}

interface ProviderSelectorProps {
    providers: Record<string, ProviderInfo>;
    currentProvider: string;
    onSelect: (provider: string) => void;
    onFixStream: () => void;
}

const PROVIDER_LABELS: Record<string, { label: string; icon: string }> = {
    peachify:    { label: 'Peachify',    icon: 'cloud-outline' },
    embedmaster: { label: 'EmbedMaster', icon: 'server-outline' },
    vidapi:      { label: 'VidAPI',      icon: 'flash-outline' },
    vidsrc:      { label: 'VidSrc',      icon: 'play-outline' },
    vidrock:     { label: 'VidRock',     icon: 'film-outline' },
    '111movies': { label: '111Movies',   icon: 'film-outline' },
};

export function ProviderSelector({ providers, currentProvider, onSelect, onFixStream }: ProviderSelectorProps) {
    const activeProviders = Object.entries(providers).filter(([_, v]) => v.active);

    return (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <HText variant="subtitle" bold>Source</HText>
                <TouchableOpacity 
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        backgroundColor: 'rgba(229, 9, 20, 0.15)',
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: R.pill,
                        borderWidth: 1,
                        borderColor: 'rgba(229, 9, 20, 0.3)',
                    }}
                    onPress={onFixStream} 
                    // @ts-ignore
                    isTVSelectable={true} 
                    accessible={true} 
                    accessibilityLabel="Fix Stream"
                >
                    <Ionicons name="refresh-outline" size={14} color={Colors.red} />
                    <HText variant="tiny" bold color={Colors.red}>Fix Stream</HText>
                </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {activeProviders.map(([key, info]) => {
                    const isSelected = key === currentProvider;
                    const meta = PROVIDER_LABELS[key] || { label: key, icon: 'cube-outline' };

                    return (
                        <TouchableOpacity
                            key={key}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                borderRadius: R.pill,
                                borderWidth: 1,
                                borderColor: isSelected ? Colors.red : 'rgba(255,255,255,0.15)',
                                backgroundColor: isSelected ? Colors.red : 'rgba(255,255,255,0.08)',
                                paddingHorizontal: 16,
                                paddingVertical: 10,
                            }}
                            onPress={() => onSelect(key)}
                            // @ts-ignore
                            isTVSelectable={true}
                            hasTVPreferredFocus={isSelected}
                            accessible={true}
                            accessibilityLabel={`${meta.label} provider${isSelected ? ', selected' : ''}`}
                        >
                            <Ionicons
                                name={meta.icon as keyof typeof Ionicons.glyphMap}
                                size={16}
                                color={isSelected ? '#fff' : 'rgba(255,255,255,0.5)'}
                            />
                            <HText variant="caption" bold color={isSelected ? "#fff" : "rgba(255,255,255,0.5)"}>
                                {meta.label}
                            </HText>
                            {info.mode === 'proxy' && (
                                <View style={{
                                    backgroundColor: 'rgba(255,255,255,0.15)',
                                    width: 18,
                                    height: 18,
                                    borderRadius: 9,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    marginLeft: 4,
                                }}>
                                    <HText variant="tiny" bold color="rgba(255,255,255,0.6)" style={{ fontSize: 9 }}>P</HText>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}
