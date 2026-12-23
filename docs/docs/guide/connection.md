---
description: "When a connection fails · Nimi Home 0.4.0 Beta guide."
---
# When a connection fails

Keep unsent work. Locate the failure before reinstalling an app, deleting anything or repeating a request.

## Sign-in did not return to Home {#login}

Start again from Home on your PC. Complete verification and consent in the system browser, then return to the original window. Keep callback URLs private. Initiate binding on the computer. Follow the prompt to check your account, device and action in [computer management](https://nimi.ai/account/runtime?lang=en). Changing the binding does not move old files.

## A page opens without my workspace {#host}

1. Keep your computer awake with Home and Runtime running. Check the web origin and confirm that both sides use the same account.
2. Look under **Connections & access**. Narrow requests may proceed with consent. Management, tunnels and broader permissions require explicit approval on the PC.
3. For a tunneled app such as Open Notebook, keep the corresponding app running on the computer. Approval for the Home console does not grant another website access.
4. Your network needs a direct WebRTC connection. If it cannot connect, continue on the computer. Closing a browser only disconnects that session. Stopping Runtime requires a restart at the PC.

## Working offline {#offline}

First sign-in needs a network. Later, some local tasks can continue under the same trusted identity with valid app permissions, services, local models and files. Downloads, cloud inference, social features and app-specific online services still require a network. Signing out, switching accounts or revoking access changes eligibility.

## Ask for help {#support}

Record OS, Home and app versions. Describe the step, expected result, message and retry. Remove account details, file contents, keys and callback parameters before [asking for help](https://nimi.ai/en/help/). For project or toolchain issues, use [developer troubleshooting](/start/troubleshooting).

[Sign-in failure or lost identity?](./continue#account) · [A damaged device](./continue#device)

## Source Basis

[Nimi Home release notes](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home guide](/desktop/) · [App catalog](https://nimi.ai/en/apps/)

