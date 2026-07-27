import { StyleSheet } from 'react-native';
import { Colors } from './colors';

export const GlobalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg0,
  },
  // Typography
  display: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.white,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.white,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    color: Colors.gray1,
    lineHeight: 26,
  },
  // Glassmorphism
  glassCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 5,
  },
  glassCardStrong: {
    backgroundColor: Colors.surface2,
    borderColor: Colors.border2,
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
  },
  // Buttons
  btnPrimary: {
    backgroundColor: Colors.neon,
    borderRadius: 50,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.neon,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  btnPrimaryText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '800',
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderColor: Colors.border2,
    borderWidth: 1,
    borderRadius: 50,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  // Form Inputs
  input: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border2,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    color: Colors.white,
    fontSize: 16,
    marginBottom: 16,
  },
  // Utility
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
