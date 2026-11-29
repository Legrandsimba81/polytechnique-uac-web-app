import { getSettings } from "@/lib/settings";
import { updateSocialSettings } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export async function SocialSection() {
  const s = await getSettings();

  const fields = [
    { name: "facebookUrl", label: "Facebook", value: s.facebookUrl, ph: "https://facebook.com/…" },
    { name: "instagramUrl", label: "Instagram", value: s.instagramUrl, ph: "https://instagram.com/…" },
    { name: "whatsappUrl", label: "WhatsApp", value: s.whatsappUrl, ph: "https://wa.me/243…" },
    { name: "twitterUrl", label: "X / Twitter", value: s.twitterUrl, ph: "https://x.com/…" },
    { name: "linkedinUrl", label: "LinkedIn", value: s.linkedinUrl, ph: "https://linkedin.com/company/…" },
    { name: "youtubeUrl", label: "YouTube", value: s.youtubeUrl, ph: "https://youtube.com/@…" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Réseaux sociaux</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={updateSocialSettings} className="space-y-4 max-w-2xl">
          {fields.map((f) => (
            <div key={f.name} className="space-y-1">
              <Label htmlFor={f.name}>{f.label}</Label>
              <Input
                id={f.name}
                name={f.name}
                type="url"
                defaultValue={f.value ?? ""}
                placeholder={f.ph}
              />
            </div>
          ))}
          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}