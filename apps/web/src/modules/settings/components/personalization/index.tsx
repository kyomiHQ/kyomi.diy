"use client";

import { BrainIcon } from "@pages/ui/icons/blode";
import { SidebarMenuButton, SidebarMenuItem } from "@pages/ui/components/sidebar";

const personalizationSection = {
  name: "Personalization",
} as const;

type PersonalizationPageNavProps = {
  isActive: boolean;
  onSelect: () => void;
};

export function PersonalizationPageNav({ isActive, onSelect }: PersonalizationPageNavProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isActive} onClick={onSelect}>
        <BrainIcon />
        <span>{personalizationSection.name}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function PersonalizationPagePanel() {
  return null;
}
