export const ARCHIPELAGO_MESSAGE_PROTOCOL = "qiuner-portfolio/archipelago";

export type ArchipelagoToHostMessage =
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.ready";
    }
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.request-return";
    }
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.project-open";
      islandId: string;
      projectId: string;
      href: string;
      label: string;
    }
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.focus-island";
      islandId: string | null;
    };

export type HostToArchipelagoMessage =
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.pause";
    }
  | {
      protocol: typeof ARCHIPELAGO_MESSAGE_PROTOCOL;
      type: "archipelago.resume";
    };

export type ArchipelagoBridgeMessage =
  | ArchipelagoToHostMessage
  | HostToArchipelagoMessage;

export function isArchipelagoBridgeMessage(
  value: unknown,
): value is ArchipelagoBridgeMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    "protocol" in value &&
    value.protocol === ARCHIPELAGO_MESSAGE_PROTOCOL &&
    "type" in value &&
    typeof value.type === "string"
  );
}
