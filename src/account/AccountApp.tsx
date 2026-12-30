import type { Locale } from '@/tools/registry';
import type { AccountPageId } from '@/config/account-paths';
import { LoginView } from './LoginView';
import { RegisterView } from './RegisterView';
import { AccountView } from './AccountView';
import { VerifyView } from './VerifyView';
import { ResetView } from './ResetView';

export default function AccountApp({ view, locale }: { view: AccountPageId; locale: Locale }) {
  switch (view) {
    case 'login':
      return <LoginView locale={locale} />;
    case 'register':
      return <RegisterView locale={locale} />;
    case 'account':
      return <AccountView locale={locale} />;
    case 'verifyEmail':
      return <VerifyView locale={locale} />;
    case 'resetPassword':
      return <ResetView locale={locale} />;
  }
}
