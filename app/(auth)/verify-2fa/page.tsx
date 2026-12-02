import { LoginSidebar } from "../login/_components";
import VerifyTwoFactorForm from "./_components/VerifyTwoFactorForm";

export default function VerifyTwoFactorPage() {
  return (
    <main className="fixed inset-0 h-dvh flex overflow-hidden">
      <LoginSidebar />
      <VerifyTwoFactorForm />
    </main>
  );
}
