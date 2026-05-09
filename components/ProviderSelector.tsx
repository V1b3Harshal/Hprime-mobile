import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HText } from './base/HText';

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
};

export function ProviderSelector({ providers, currentProvider, onSelect, onFixStream }: ProviderSelectorProps) {
    const activeProviders = Object.entries(providers).filter(([_, v]) => v.active);

    return (
        <View className="px-4 py-3">
            <View className="flex-row justify-between items-center mb-3">
                <HText variant="subtitle" className="font-bold">Source</HText>
                <TouchableOpacity 
                    className="flex-row items-center gap-1.5 bg-[#e5091426] px-3 py-1.5 rounded-full border border-[#e509144d]" 
                    onPress={onFixStream} 
                    // @ts-ignore
                    isTVSelectable={true} 
                    accessible={true} 
                    accessibilityLabel="Fix Stream"
                >
                    <Ionicons name="refresh" size={16} color="#e50914" />
                    <HText className="text-netflix-red text-[13px] font-semibold">Fix Stream</HText>
                </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2.5">
                {activeProviders.map(([key, info]) => {
                    const isSelected = key === currentProvider;
                    const meta = PROVIDER_LABELS[key] || { label: key, icon: 'cube-outline' };

                    return (
                        <TouchableOpacity
                            key={key}
                            className={`flex-row items-center gap-2 px-4 py-2.5 rounded-full border ${isSelected ? "bg-netflix-red border-netflix-red" : "bg-[#1a1a1a] border-[#333]"}`}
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
                                color={isSelected ? '#fff' : '#aaa'}
                            />
                            <HText className={`text-sm font-semibold ${isSelected ? "text-white" : "text-[#aaa]"}`}>
                                {meta.label}
                            </HText>
                            {info.mode === 'proxy' && (
                                <View className="bg-white/15 w-[18px] h-[18px] rounded-full justify-center items-center">
                                    <HText className="text-[#aaa] text-[10px] font-bold">P</HText>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}
