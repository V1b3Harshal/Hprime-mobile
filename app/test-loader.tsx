import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LDRLoader } from '../components/LDRLoader';
import { Stack } from 'expo-router';

export default function TestLoaderPage() {
    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: 'LDR Animation Test', headerShown: true, headerStyle: { backgroundColor: '#000' }, headerTintColor: '#fff' }} />
            <LDRLoader />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
