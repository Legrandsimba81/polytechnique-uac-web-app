import { getSettings } from "@/lib/settings";
import { updateContactSettings } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export async function ContactSection() {
  const s = await getSettings();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Coordonnées de contact</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={updateContactSettings} className="space-y-4 max-w-2xl">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="contactEmail">Email public</Label>
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                defaultValue={s.contactEmail ?? ""}
                placeholder="contact@polytechnique.cd"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="contactPhone">Téléphone</Label>
              <Input
                id="contactPhone"
                name="contactPhone"
                defaultValue={s.contactPhone ?? ""}
                placeholder="+243…"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="contactAddress">Adresse</Label>
            <Input
              id="contactAddress"
              name="contactAddress"
              defaultValue={s.contactAddress ?? ""}
              placeholder="Avenue de la Libération, Campus…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="contactCity">Ville</Label>
              <Input
                id="contactCity"
                name="contactCity"
                defaultValue={s.contactCity ?? ""}
                placeholder="Kinshasa"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="contactHours">Horaires</Label>
              <Input
                id="contactHours"
                name="contactHours"
                defaultValue={s.contactHours ?? ""}
                placeholder="Lun-Ven, 8h-17h"
              />
            </div>
          </div>

          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}