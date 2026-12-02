"use client";

import { ToggleIcon } from "@pages/ui/icons/blode";
import { SidebarMenuButton, SidebarMenuItem } from "@pages/ui/components/sidebar";

const advancedSection = {
  description: "Update advanced preferences and account-level controls.",
  icon: ToggleIcon,
  name: "Advanced",
} as const;

type AdvancedPageNavProps = {
  isActive: boolean;
  onSelect: () => void;
};

export function AdvancedPageNav({ isActive, onSelect }: AdvancedPageNavProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isActive} onClick={onSelect}>
        <ToggleIcon />
        <span>{advancedSection.name}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AdvancedPagePanel() {
  return null;
}
