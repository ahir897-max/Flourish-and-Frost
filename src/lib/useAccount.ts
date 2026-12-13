import { useEffect, useState } from "react";
import { getCurrentAccount, type Account } from "./accountAPI";
import { supabase } from "../../utils/supabase/client";

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const session = (await supabase.auth.getSession()).data.session;
      if (!active) return;
      if (!session) {
        setAccount(null);
        setLoading(false);
        return;
      }
      try {
        const current = await getCurrentAccount();
        if (active) setAccount(current);
      } catch {
        if (active) setAccount(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      if (active) {
        setLoading(true);
        window.setTimeout(() => void load(), 0);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { account, loading };
}
