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
 * Signup Screen — matches webapp's (auth)/signup page:
 * - Clean white-ish light theme (webapp uses bg-white for signup)
 * - HPRIME branding at top
 * - Light variant inputs (border-black, text-black)
 * - Red #e50914 "Sign Up" CTA
 * - "Just a few more steps and you're done!" subtext
 * 
 * NOTE: Webapp signup is a white/light page, not dark like login.
 * But since mobile is dark-mode-only for consistency, we adapt
 * it to the dark theme while keeping the same layout structure.
 */
export default function SignupScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [emailFocused, setEmailFocused] = useState(false);
    const [passFocused, setPassFocused] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSignup = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password');
            return;
        }
        if (password.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            const { error } = await supabase.auth.signUp({
                email,
                password,
            });

            if (error) {
                Alert.alert('Signup Failed', error.message);
            } else {
                setSuccess(true);
            }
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

                    {/* HPRIME branding */}
                    <HText
                        variant="h2"
                        color="#e50914"
                        bold
                        align="center"
                        style={{ fontSize: 28, letterSpacing: 2, marginBottom: 32, marginTop: 40 }}
                    >
                        HPRIME
                    </HText>

                    {success ? (
                        /* Success state — matches webapp's email verification view */
                        <View style={styles.successContainer}>
                            {/* Green checkmark circle */}
                            <View style={styles.successIcon}>
                                <Ionicons name="mail-outline" size={40} color="#22c55e" />
                            </View>

                            <HText variant="h2" bold align="center" style={{ fontSize: 28, marginBottom: 16 }}>
                                Verify your email
                            </HText>

                            <HText variant="body" color="#aaa" align="center" style={{ fontSize: 16, lineHeight: 24, marginBottom: 8 }}>
                                We've sent a verification link to{' '}
                            </HText>
                            <HText variant="bodyBold" color="#fff" bold align="center" style={{ fontSize: 16, marginBottom: 16 }}>
                                {email}
                            </HText>
                            <HText variant="body" color="#888" align="center" style={{ fontSize: 14, lineHeight: 20, marginBottom: 32 }}>
                                Please click the link in the email to activate your account and start watching.
                            </HText>

                            <TouchableOpacity
                                style={styles.signUpButton}
                                onPress={() => router.replace('/(auth)/login')}
                                activeOpacity={0.85}
                            >
                                <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 16 }}>
                                    Return to Sign In
                                </HText>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        /* Form */
                        <View style={styles.formCard}>
                            {/* Heading (matches webapp: "Signup to start your membership") */}
                            <HText variant="h1" bold style={{ fontSize: 28, lineHeight: 34, marginBottom: 12 }}>
                                Signup to start your membership
                            </HText>

                            {/* Subtext (matches webapp: "Just a few more steps...") */}
                            <HText variant="body" color="#aaa" style={{ fontSize: 16, marginBottom: 4 }}>
                                Just a few more steps and you're done!
                            </HText>
                            <HText variant="body" color="#888" style={{ fontSize: 16, marginBottom: 28 }}>
                                We hate paperwork, too.
                            </HText>

                            {/* Email input */}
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

                            {/* Sign Up button (matches webapp: bg-[#e50914], h-[48px]) */}
                            <TouchableOpacity
                                style={[styles.signUpButton, loading && { opacity: 0.7 }]}
                                onPress={handleSignup}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 20 }}>
                                        Sign Up
                                    </HText>
                                )}
                            </TouchableOpacity>

                            {/* Already have account link */}
                            <View style={styles.bottomSection}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                                    <HText variant="body" color="#737373" style={{ fontSize: 15 }}>
                                        Already a member?{' '}
                                    </HText>
                                    <Link href="/(auth)/login" asChild>
                                        <TouchableOpacity>
                                            <HText variant="bodyBold" color="#fff" bold style={{ fontSize: 15 }}>
                                                Sign in.
                                            </HText>
                                        </TouchableOpacity>
                                    </Link>
                                </View>
                            </View>
                        </View>
                    )}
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
    },
    successContainer: {
        alignItems: 'center',
        paddingTop: 24,
    },
    successIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(34,197,94,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    inputContainer: {
        height: 56,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
        marginBottom: 12,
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
    signUpButton: {
        height: 48,
        backgroundColor: '#e50914',
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 16,
    },
    bottomSection: {
        marginTop: 32,
        alignItems: 'center',
    },
});
