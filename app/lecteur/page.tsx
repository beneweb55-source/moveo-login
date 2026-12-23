import type { Metadata } from 'next';
import LocalPlayer from './LocalPlayer';

export const metadata: Metadata = { title: 'Lecteur — Moveo' };

export default function LecteurPage() {
  return <LocalPlayer />;
}
