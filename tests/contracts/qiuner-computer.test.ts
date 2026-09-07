// Qiuner OS 契约测试覆盖共享电脑界面的数据接入和基础操作。
// 真实屏幕命中位置仍由各 World 的浏览器渲染验证。
import { describe, expect, it, vi } from "vitest";
import { createQiunerComputer } from "../../src/worlds/computer/qiuner-os";

describe("Qiuner OS computer overlay", () => {
  it("opens project apps from the studio laptop", () => {
    const onOpenChange = vi.fn();
    const computer = createQiunerComputer({ onOpenChange });

    document.body.append(computer.root);
    computer.open("studio");

    expect(computer.isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(computer.root.textContent).toContain("Projects in Motion");
    expect(computer.root.textContent).toContain("Claude Nexus");

    computer.close();
    expect(computer.isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    computer.dispose();
  });

  it("runs terminal commands from the linework monitor", () => {
    const computer = createQiunerComputer();
    document.body.append(computer.root);
    computer.open("linework");

    const input = computer.root.querySelector<HTMLInputElement>("[data-os-terminal-input]")!;
    input.value = "worlds";
    input.form!.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));

    expect(computer.root.textContent).toContain("commands: projects");
    expect(computer.root.textContent).toContain("线稿世界");
    expect(computer.root.textContent).toContain("Qiuner’s Room");
    computer.dispose();
  });
});
