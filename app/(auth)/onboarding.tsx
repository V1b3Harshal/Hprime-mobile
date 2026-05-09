import React, { useState } from 'react';
import {
    View,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Alert,
    ScrollView,
    StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../../lib/api';
import { router } from 'expo-router';
import { HText } from '../../components/base/HText';

const GENRES = [
    { id: 28, name: 'Action' },
    { id: 12, name: 'Adventure' },
    { id: 16, name: 'Animation' },
    { id: 35, name: 'Comedy' },
    { id: 80, name: 'Crime' },
    { id: 99, name: 'Documentary' },
    { id: 18, name: 'Drama' },
    { id: 10751, name: 'Family' },
    { id: 14, name: 'Fantasy' },
    { id: 36, name: 'History' },
    { id: 27, name: 'Horror' },
    { id: 10402, name: 'Music' },
    { id: 9648, name: 'Mystery' },
    { id: 10749, name: 'Romance' },
    { id: 878, name: 'Sci-Fi' },
    { id: 53, name: 'Thriller' },
];

/**
 * Onboarding Screen — Netflix-style profile setup.
 * Matches the webapp's dark premium aesthetic with
 * #e50914 accent, consistent input styling, and genre pills.
 */
export default function OnboardingScreen() {
    const [displayName, setDisplayName] = useState('');
    const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [nameFocused, setNameFocused] = useState(false);

    const toggleGenre = (id: number) => {
        setSelectedGenres(prev =>
            prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
        );
    };

    const handleComplete = async () => {
        if (!displayName.trim()) {
            Alert.alert('Required', 'Please enter a display name');
            return;
        }

        setLoading(true);
        try {
            const res = await api.put('/v1/user/profile', {
                displayName,
                preferences: { favoriteGenres: selectedGenres },
            });

            if (res.success) {
                router.replace('/(tabs)');
            } else {
                Alert.alert('Error', 'Failed to save profile');
            }
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Network error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
            <LinearGradient
                colors={['#000', '#0a0a0a', '#141414']}
                style={StyleSheet.absoluteFill}
            />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* HPRIME branding */}
                <HText
                    variant="h2"
                    color="#e50914"
                    bold
                    align="center"
                    style={{ fontSize: 24, letterSpacing: 2, marginBottom: 32 }}
                >
                    HPRIME
                </HText>

                <HText variant="h1" bold style={{ fontSize: 28, lineHeight: 34, marginBottom: 8 }}>
                    Set up your profile
                </HText>
                <HText variant="body" color="#888" style={{ fontSize: 16, marginBottom: 36 }}>
                    Help us personalize your experience
                </HText>

                {/* Display Name — Netflix input style */}
                <HText variant="bodyBold" bold style={{ fontSize: 15, marginBottom: 10 }}>
                    Display Name
                </HText>
                <View style={[styles.inputContainer, nameFocused && styles.inputFocused]}>
                    <TextInput
                        style={styles.input}
                        placeholder="e.g. John Doe"
                        placeholderTextColor="rgba(255,255,255,0.3)"
                        value={displayName}
                        onChangeText={setDisplayName}
                        onFocus={() => setNameFocused(true)}
                        onBlur={() => setNameFocused(false)}
                    />
                </View>

                {/* Genre Selection */}
                <HText variant="bodyBold" bold style={{ fontSize: 15, marginBottom: 10, marginTop: 28 }}>
                    Favorite Genres
                </HText>
                <HText variant="body" color="#666" style={{ fontSize: 13, marginBottom: 16 }}>
                    Select genres you enjoy watching
                </HText>

                <View style={styles.genreGrid}>
                    {GENRES.map(genre => {
                        const isSelected = selectedGenres.includes(genre.id);
                        return (
                            <TouchableOpacity
                                key={genre.id}
                                style={[styles.genreChip, isSelected && styles.genreChipSelected]}
                                onPress={() => toggleGenre(genre.id)}
                                activeOpacity={0.7}
                            >
                                <HText
                                    variant="body"
                                    color={isSelected ? '#fff' : '#aaa'}
                                    bold
                                    style={{ fontSize: 13 }}
                                >
                                    {genre.name}
                                </HText>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Get Started button */}
                <TouchableOpacity
                    style={[styles.button, loading && { opacity: 0.7 }]}
                    onPress={handleComplete}
                    disabled={loading}
                    activeOpacity={0.85}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 18 }}>
                            Get Started
                        </HText>
                    )}
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: 24,
        paddingTop: 64,
        paddingBottom: 60,
    },
    inputContainer: {
        height: 56,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
    },
    inputFocused: {
        borderColor: '#fff',
        borderWidth: 2,
    },
    input: {
        color: '#fff',
        fontSize: 16,
        paddingHorizontal: 16,
    },
    genreGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    genreChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    genreChipSelected: {
        backgroundColor: '#e50914',
        borderColor: '#e50914',
    },
    button: {
        height: 48,
        backgroundColor: '#e50914',
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 36,
    },
});
