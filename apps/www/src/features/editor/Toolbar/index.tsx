import Link from "next/link";
import { Group } from "@mantine/core";
import styled from "styled-components";
import toast from "react-hot-toast";
import { AiOutlineFullscreen } from "react-icons/ai";
import { FaChrome } from "react-icons/fa";
import { FaGithub } from "react-icons/fa6";
import { JSONCrackLogo } from "../../../layout/JSONCrackBrandLogo";
import { FileMenu } from "./FileMenu";
import { ThemeToggle } from "./ThemeToggle";
import { ToolsMenu } from "./ToolsMenu";
import { ViewMenu } from "./ViewMenu";
import { StyledToolElement } from "./styles";

const StyledTools = styled.div`
  position: relative;
  display: flex;
  width: 100%;
  align-items: center;
  gap: 4px;
  justify-content: space-between;
  height: 45px;
  padding: 6px 12px;
  background: ${({ theme }) => theme.TOOLBAR_BG};
  color: ${({ theme }) => theme.SILVER};
  z-index: 36;
  border-bottom: 1px solid ${({ theme }) => theme.SILVER_DARK};

  flex-shrink: 0;

  @media (max-width: 520px) {
    padding: 4px 8px;
    button {
      min-height: 36px;
    }
  }
`;

function fullscreenBrowser() {
  if (!document.fullscreenEnabled) {
    toast.error("Fullscreen is unavailable in this browser.");
  } else if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {
      toast.error("Unable to enter fullscreen mode.");
    });
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

export const Toolbar = ({ compact }: { compact: boolean }) => {
  return (
    <StyledTools>
      <Group gap={compact ? 2 : "xs"} wrap="nowrap">
        <JSONCrackLogo
          fontSize={compact ? "1.35rem" : "14px"}
          hideLogo={!compact}
          hideText={compact}
        />
        <FileMenu compact={compact} />
        <ViewMenu />
        <ToolsMenu />
      </Group>
      <Group gap={compact ? 2 : "xs"} wrap="nowrap">
        <ThemeToggle />
        {!compact && (
          <>
            <Link
              href="https://chromewebstore.google.com/detail/json-crack/hbaeglefdflnhodchjiaphmheaojikhh"
              rel="noopener"
              target="_blank"
            >
              <StyledToolElement title="Get Chrome Extension">
                <FaChrome size="20" />
              </StyledToolElement>
            </Link>
            <Link href="https://github.com/AykutSarac/jsoncrack.com" rel="noopener" target="_blank">
              <StyledToolElement title="GitHub">
                <FaGithub size="20" />
              </StyledToolElement>
            </Link>
          </>
        )}
        <StyledToolElement title="Fullscreen" onClick={fullscreenBrowser}>
          <AiOutlineFullscreen size="20" />
        </StyledToolElement>
      </Group>
    </StyledTools>
  );
};
