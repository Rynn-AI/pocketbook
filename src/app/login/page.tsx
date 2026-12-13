import type { Metadata } from 'next';
import { Brand } from '@/components/brand';
import { banknoteBackground, Guilloche } from '@/components/money/banknote-card';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Masuk · Pocketbook' };

export default function LoginPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col justify-center overflow-hidden px-6 py-12">
      {/* Dua lembar "uang kertas" miring di latar: dekorasi saja. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80">
        <span
          className="absolute -top-6 -right-16 h-52 w-80 rotate-[-12deg] overflow-hidden rounded-[1.6rem] opacity-80"
          style={{ background: banknoteBackground('#2f6fd6') }}
        >
          <Guilloche />
        </span>
        <span
          className="absolute top-24 -right-28 h-52 w-80 rotate-[-4deg] overflow-hidden rounded-[1.6rem] opacity-90"
          style={{ background: banknoteBackground('#d64545') }}
        >
          <Guilloche />
        </span>
        <span className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background" />
      </div>

      <div className="mx-auto w-full max-w-sm">
        <Brand size="lg" />
        <h1 className="mt-6 text-lg font-semibold">Masuk ke Pocketbook</h1>
        <p className="mt-1 text-muted-foreground">Uang saku dan catatan kuliah dalam satu tempat.</p>
        <div className="mt-8">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
