import { useQuery, useMutation } from "@tanstack/react-query";
import { apiUrl } from "@/lib/api-base";
import { apiRequest } from "@/lib/queryClient";

export function usePitchDeckStatus(email: string) {
  return useQuery<{ status: string }>({
    queryKey: [`/api/ethereal/pitch-deck/status?email=${encodeURIComponent(email)}`],
    enabled: !!email
  });
}

export function useVerifyToken(token: string) {
  return useQuery<{ valid: boolean; expired?: boolean; name?: string }>({
    queryKey: [`/api/ethereal/pitch-deck/verify?token=${token}`],
    enabled: !!token,
    retry: false
  });
}

export function useSubmitEnquiry() {
  return useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data, browserType: navigator.userAgent };
      const res = await apiRequest("POST", "/api/ethereal/enquiry", payload);
      return res.json();
    }
  });
}

export function useRequestPitchDeck() {
  return useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        name: data.name ?? data.fullName,
        email: data.email,
        phone: data.phone,
        company: data.company,
        message: data.message,
      };
      const res = await fetch(apiUrl("/api/ethereal/pitch-deck/request"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      // 409 = duplicate email — return status info instead of throwing
      if (res.status === 409) {
        const json = await res.json().catch(() => ({}));
        return { duplicate: true, existingStatus: json.status as string | undefined };
      }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`${res.status}: ${text}`);
      }
      return res.json();
    }
  });
}

export function useTrackSlideView() {
  return useMutation({
    mutationFn: async (data: { token: string; slideIndex: number; timeSpentSeconds: number }) => {
      const res = await apiRequest("POST", "/api/ethereal/pitch-deck/view", data);
      return res.json();
    }
  });
}
