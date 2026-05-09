import { useState } from 'react';
import {
    View,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { router, Link } from 'expo-router';
import { HText } from '../../components/base/HText';

/**
 * Login Screen — matches webapp's (auth)/login page:
 * - Dark background with gradient overlay
 * - HPRIME branding at top
 * - Netflix-style floating label inputs (bg-black/40, border-white/50)
 * - Red #e50914 "Sign In" button
 * - "New to HPrime? Sign up now." footer text
 */
export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [emailFocused, setEmailFocused] = useState(false);
    const [passFocused, setPassFocused] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password');
            return;
        }

        setLoading(true);
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                Alert.alert('Login Failed', error.message);
            } else {
                router.replace('/');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {/* Background gradient (matches webapp bg-black/40 + gradient overlay) */}
            <LinearGradient
                colors={['#000', '#0a0a0a', '#141414']}
                style={StyleSheet.absoluteFill}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Back button */}
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* HPRIME branding (matches webapp logo in header) */}
                    <HText
                        variant="h2"
                        color="#e50914"
                        bold
                        align="center"
                        style={{ fontSize: 28, letterSpacing: 2, marginBottom: 48, marginTop: 40 }}
                    >
                        HPRIME
                    </HText>

                    {/* Form card (matches webapp: bg-black/70, max-w-[450px]) */}
                    <View style={styles.formCard}>
                        {/* Title (matches webapp h1: text-[32px] font-bold text-white) */}
                        <HText
                            variant="h1"
                            bold
                            style={{ fontSize: 32, marginBottom: 28 }}
                        >
                            Sign In
                        </HText>

                        {/* Email input (matches webapp NetflixInput dark variant) */}
                        <View style={[
                            styles.inputContainer,
                            emailFocused && styles.inputFocused,
                        ]}>
                            <HText
                                variant="tiny"
                                color="rgba(255,255,255,0.7)"
                                style={[
                                    styles.floatingLabel,
                                    (emailFocused || email) && styles.floatingLabelActive,
                                ]}
                            >
                                Email
                            </HText>
                            <TextInput
                                style={[styles.input, (emailFocused || email) && { paddingTop: 22 }]}
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                onFocus={() => setEmailFocused(true)}
                                onBlur={() => setEmailFocused(false)}
                            />
                        </View>

                        {/* Password input */}
                        <View style={[
                            styles.inputContainer,
                            passFocused && styles.inputFocused,
                        ]}>
                            <HText
                                variant="tiny"
                                color="rgba(255,255,255,0.7)"
                                style={[
                                    styles.floatingLabel,
                                    (passFocused || password) && styles.floatingLabelActive,
                                ]}
                            >
                                Password
                            </HText>
                            <TextInput
                                style={[styles.input, (passFocused || password) && { paddingTop: 22 }]}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                onFocus={() => setPassFocused(true)}
                                onBlur={() => setPassFocused(false)}
                            />
                            <TouchableOpacity
                                style={styles.eyeButton}
                                onPress={() => setShowPassword(!showPassword)}
                            >
                                <Ionicons
                                    name={showPassword ? 'eye-off' : 'eye'}
                                    size={20}
                                    color="rgba(255,255,255,0.5)"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Sign In button (matches webapp: bg-[#e50914] h-[40px] rounded-[4px]) */}
                        <TouchableOpacity
                            style={[styles.signInButton, loading && { opacity: 0.7 }]}
                            onPress={handleLogin}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 16 }}>
                                    Sign In
                                </HText>
                            )}
                        </TouchableOpacity>

                        {/* Forgot password link */}
                        <TouchableOpacity style={styles.forgotButton}>
                            <HText variant="body" color="#b3b3b3" style={{ fontSize: 13 }}>
                                Forgot password?
                            </HText>
                        </TouchableOpacity>

                        {/* Spacer */}
                        <View style={{ flex: 1 }} />

                        {/* Bottom text (matches webapp: "New to HPrime? Sign up now.") */}
                        <View style={styles.bottomSection}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <HText variant="body" color="#737373" style={{ fontSize: 16 }}>
                                    New to HPrime?{' '}
                                </HText>
                                <Link href="/(auth)/signup" asChild>
                                    <TouchableOpacity>
                                        <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 16 }}>
                                            Sign up now.
                                        </HText>
                                    </TouchableOpacity>
                                </Link>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    backButton: {
        marginTop: 52,
        width: 40,
        height: 40,
        justifyContent: 'center',
    },
    formCard: {
        flex: 1,
        paddingBottom: 40,
    },
    inputContainer: {
        height: 56,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
        marginBottom: 16,
        justifyContent: 'center',
        position: 'relative',
    },
    inputFocused: {
        borderColor: '#fff',
        borderWidth: 2,
    },
    floatingLabel: {
        position: 'absolute',
        left: 16,
        top: 18,
        fontSize: 16,
    },
    floatingLabelActive: {
        top: 6,
        fontSize: 11,
    },
    input: {
        flex: 1,
        color: '#fff',
        fontSize: 16,
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    eyeButton: {
        position: 'absolute',
        right: 16,
        top: 18,
    },
    signInButton: {
        height: 44,
        backgroundColor: '#e50914',
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    forgotButton: {
        alignSelf: 'flex-end',
        marginTop: 12,
    },
    bottomSection: {
        marginTop: 48,
    },
});
