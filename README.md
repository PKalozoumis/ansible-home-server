# 💻 Home Server

This repository maintains the setup steps of my personal home server. For the deployment of nearly every application, **Docker** is used, while **Ansible** helps orchestrate the entire setup process. The majority of applications in this repository fall under **FOSS (Free and Open Source Software)**.

Access to the server is achieved through port forwarding, using a free **No-IP** domain that points directly to a public IP address (outside CGNAT) and automatically renews if needed. To make provision for strict firewall rules, primarily from the source network, **Tailscale** is also configured, providing an alternative and more secure connection method, which also helps bypass CGNAT if it ever became necessary. Certain sensitive programs, like **remote desktop**, can also exclusively be accessed through Tailscale. As we are limited to free domains, subdomains are not available and for every app we need to explicitly provide a port in the URL. All apps run behind a **Caddy reverse proxy** to achieve encrypted traffic through **HTTPS** with minimal setup and automatic SSL certificate provisioning.

> [!NOTE]
> No personal settings or data are included in this repository, as it's purely for setup and not extended configuration.

# 🛠 Hardware
The server runs on an old Turbo-X laptop from 2015 that originally came with Windows 10. The following table lists its specs:

| Component | Specification |
|---|---|
| Operating System | Ubuntu 24.04.5 LTS |
| CPU | Intel(R) Core(TM) i5-4210U CPU @ 1.70GHz |
| Cores | 4|
|Threads per Core| 1 |
| GPU | NVIDIA GeForce 840M |
| RAM | 4 GB DDR3L (upgradeable) |
| Storage | 240 GB KINGSTON SA400S37240G SSD|
| External Storage | 500 GB Seagate ST9500420AS HDD |
| Motherboard | PEGATRON CORPORATION D15B |

(Apparently this laptop had a GPU, and I only just discovered this...)

Everything in this repository has also been tested on an equivalent VirtualBox VM running on a Windows 10 host.

# 📚 Contained Apps & Personal Use Cases

In this section, I list every app present on the server and explain my reasoning behind its inclusion. This part does not go into how to setup these apps. For that, refer to the Setup section.

# Caddy

<p align="left">
  <img src="README_ASSETS/caddy_alt.png" width="30%" />
</p>

The reverse proxy is the cornerstone of any good home server, as all traffic passes through it for SSL encryption before being directed to the correct Docker container. Caddy is particularly good for this, as it is undoubtedly the simplest reverse proxy available.

When installed through Docker, Caddy gets its own custom bridge network. All other Docker container must be in this network, in addition to any other potential networks, so that Caddy can access their ports without explicit publishing. For every app behind the reverse proxy, Caddy simply has to publish and forward the respective port. This comes with several benefits:

- It ensures that unencrypted traffic isn't possible
- The number of listening ports is minimized
- If two containers listen to the same port, they are treated as different hosts in the Caddy network and there is no conflict.



## No-IP Dynamic Update Client (DUC)

<p align="left">
  <img src="README_ASSETS/noip.png" width="28%" />
</p>

For our No-IP domain to work without issue, we need to periodically update it with the public IP our server sees. One way to do this is through the router, but this isn't always reliable, nor is it supported by all models.

The best approach is to use the No-IP DUC, which is a daemon that runs on a LAN device and grabs your network's public IP. In our case, the DUC runs on the server itself.

## Tailscale
<p align="left">
  <img src="README_ASSETS/tailscale.png" width="35%" />
</p>

While No-IP is one way to gain access to your server, Tailscale also offers free domains, and has the additional benefit of bypassing CGNAT and firewalls. This is achieved through your own private network, called a "Tailnet", that only your Tailscale account can access through a VPN connection, and which gives each of your devices a designated IP and domain. This means you have direct access to all devices within the Tailnet, so you can access the server without the need to expose public ports on your router. This makes it an ideal choice for applications that require an extra level of security.

## Syncthing

<p align="left">
  <img src="README_ASSETS/syncthing.png" width="37%" />
</p>

This was the first proper app I added to the server. It works on all OSes as a web app, and even has an [Android equivalent](https://f-droid.org/packages/com.github.catfriend1.syncthingfork/). I use for the following:

- My original goal was to backup game saves automatically, mainly from Steam and eventually Retroarch and even Minecraft too.
- I use it to sync my Obsidian notes across all devices. This is something I need on a daily basis, so it's a huge time-saver
- It is very convenient as a personal cloud storage option; like a Dropbox replacement with infinite storage.


This is also a good place to mention KeePass, the free password manager. It keeps an encrypted database file that you can easily sync across all your different devices using Syncthing. It is cross-platform, gathers all your passwords across apps, browsers, programs, etc. in one convenient place and even helps you generate secure passwords that you won't have to remember.

<p align="center">
  <img src="README_ASSETS/keepass.png" width="30%" />
</p>

- On Windows/Linux, the best option is **KeePassXC**. It can integrate with the browser through an [extension](https://chromewebstore.google.com/detail/keepassxc-browser/oboonakemofpalcgghocfoadofidjkkk), acting as a good replacement to your browser's password manager.

- On Android you definitely want to go with **KeePassDX**. It supports auto-complete across all websites and apps, allows fingerprint unlocking and has a special keyboard layout you can use in the rare case that an app isn't supported. It is definitely better than whatever terrible "password manager" may have come pre-installed in your device (looking at you Samsung Pass)...


### ❓ Why use a server for Syncthing
Technically, a server is not required to run Syncthing, as it works sort of like a P2P application. However, keeping your own central server presents several noteworthy benefits:

- **Availability**: Not all devices in my Syncthing network are connected at all times. Since the server is always up, it can facilitate syncing on demand, when a device goes online. In other words, there is always a way to get the latest files, even if every other peer is down.

- **Scalability of connections**: Under strict firewalls, I may be unable to access Syncthing's ports for discovery and file transfer. There are two ways to solve this through Tailscale:
     - Go to every "client" device and change every other Remote Device's IP from "dynamic" to its Tailnet domain. Evidently, this does not scale well. Having one central Remote Device (the server) means that I only have to do this once per client. 

     - Even more conveniently, I can run my own instance of Syncthing's discovery server that supports Tailscale connections. So instead of specifying the server's Tailnet domain, I can simply configure the discovery servers per client to point to the Tailscale discovery server.

- **Star topology gives a sense of control**: Syncthing has been tested to work very well in all-to-all scenarios, without any conflict errors or data loss. Nevertheless, I personally can't help but worry about the chaos this could introduce. Even if these fears are entirely unfounded (they are), perception matters a lot when it comes to trusting a program to handle your important files. Having one hub device establishes a clear authority and gives the illusion of predictability, as it allows the user to maintain a simple mental model about the flow of data.

- **Privacy**: Syncthing uses its own Device Identifiers to allow sync between two devices. Normally, Syncthing maps these device IDs to IPs through global discovery servers, where each Syncthing instance announces itself. This doesn't mean that those servers can steal your data, since everything is end-to-end encrypted, and the server don't even participate in file transfers nor can they force a pairing for syncing. However, they are able to track your IP over time, if this is something you're worried about. Having your own discovery server prevents this entirely.

## Immich

<p align="left">
  <img src="README_ASSETS/immich.png" width="37%" />
</p>

Ok seriously, can we talk about how most modern phones don't even have an SD slot anymore? Where am I supposed to access years of photos now on the go? Why would they think to remove such an important feature using "speed", "unreliability" and "obsolescence" as excuses when to this day there isn't any viable technological alternative? Why do we allow for technology to purposefully regress so they can either upsell the bigger storage models or worse, lock us into cloud subscriptions?

Keep your clouds to the rainy days. Right now, Immich is my sunshine.

Immich is a private Google Photos replacement. It allows you to create albums of your photos from external folders or to upload photos on demand. It supports a lot of the features you'd expect, like a map, highlights, search filters, detailed metadata, custom album thumbnails, an editor and a modern UI. It also has some cool machine learning features, like facial recognition, that I don't personally use because they will fry my server...

## NoMachine
Most of this server was made in the span of a couple of days. I was in a rush to get everything working, as I was on leave and would soon have to return for my mandatory military service (that's how it works in Greece; unironically a great time btw).

But what if I hadn't thought of something? Sure, SSH exist, but I still wouldn't be able to publish a port on the home router. That's where remote desktop comes in.

At the time, NoMachine was a decent option. It was free and had great performance. But apparently they've discontinued their free plan now. While my setup still works, I still feel compelled to find an alternative.

## Actual Budget
<p align="left">
  <img src="README_ASSETS/actual.png" width="40%" />
</p>

A few months ago, I noticed I had spent an unusual amount of money, all in one month. And the weirdest thing was, I couldn't even tell where it went. That's when I found out about Actual. 

Actual Budget is an app for managing your finances. By default it uses [envelope budgeting](https://actualbudget.org/docs/getting-started/envelope-budgeting/), meaning that you create a  budget at the start of each month to distribute your available funds across multiple spending categories (envelopes), depending on how much you're willing to spend in each one (e.g. groceries). Depending on your real expenses on each category, you can either overspend and cover the "debt" from next month's total available money, or let excess money accumulate on that envelope, to spend the following months. Any income within the month can either be used to extend the envelope limits, or to be held for next month's budget, allowing you to build a buffer over time.

Now forget about all of that, as I'm personally using it as a glorified Excel sheet.

I definitely plan to use it for its intended purpose eventually. But for now, I use [tracking budgeting](https://actualbudget.org/docs/getting-started/tracking-budget/) and mainly just input transactions as they come, to categorize expenses. In addition to this, I also made a tiny Node.js server that accepts bank notifications and creates new Actual transactions. It categorizes the transaction automatically based on the payee information. The notifications are sent from Android to the server through Macrodroid, which also creates a small UI for selecting the purchase category, in case the payee hasn't appeared before. This makes the entire process require minimal user interaction, without necessarily connecting your bank to Actual.

With all that, the answer to my original question was actually rather boring. It was just the vending machine... Be careful out there, those small things can add up!


## Ntfy

Ntfy is a service that sends push notifications directly to your phone via a REST API on the server. I originally wanted to use this to be notified about certain server events (e.g. external drive disconnected or SSH login), but I  was surprised to find out it also doubles as a UnifiedPush server and distributor (on top of being a publisher through its web UI), which became useful later on.

For extra security, I have done the following:
- Enabled the GUI login screen

- Disabled the ability to sign up
- Created `admin` and `user` users with the respective roles. Admins can publish and subscribe to any topic, whereas users have to be given explicit permissions. In my setup, the `user` can only subscribe to a main topic, but never publish
- Set default access to `deny-all`
- We allow anonymous users to freely publish to UnifiedPush topics (starting with `up*`), because that's how the protocol works. This is not dangerous for the following reasons:
  - Ntfy's security model is based entirely on the topic name's complexity. It's essentially your password. As long as you keep that secret, nobody can publish. This also means that locking everything behind login is technically pointless (especially if you have proper access control), but I still wanted to do it

  - UnifiedPush is mostly used to "wake up" the push client. The actual data is sent through a different connection

## Stirling PDF

One of the things I need to do frequently is convert images to PDF and vice-versa. Sometimes even concatenate PDFs. The most convenient way to do this is through online tools, but this quickly becomes a privacy concern. So I'm using this self-hosted alternative instead.

## FreshRSS
<p align="left">
  <img src="README_ASSETS/freshrss.png" width="40%" />
</p>

I'm self-hosting the news. Because when you start self-hosting, apparently you have to do it for everything.

## Find My Device

<p align="left">
  <img src="README_ASSETS/fmd.png" width="28%" />
</p>

## IT-Tools
This is a collection of tools
Similar to Stirling PDF, there are times where I want to

## Forgejo


This allows you to find your 

## Old Projects
<p align="left">
  <img src="README_ASSETS/movfast.png" width="50%" />
</p>

I also host some of my university projects that relied on a backend server. These are not meant to run at all times. They're only here for testing purposes and as a cool trick, in case I ever want to see them run again.

- [**Movfast**](https://github.com/PKalozoumis/MOVFAST-CEID-SOFTWARE-ENGINEERING-2024): Design and implementation of an Android application for vehicle rentals and taxi services
- [**Web Project**](https://github.com/PKalozoumis/CEID-WEB-PROJECT-2023): Volunteer coordination platform for natural disasters in HTML/CSS/JS and Node.js 

# How to Setup
First, clone this repository and enter the directory:

```shell
git clone git@github.com:PKalozoumis/ansible-home-server.git

cd ansible-home-server
```

## About Ansible
Ansible has two node types:
- **Control node**: Sends Ansible commands
- **Managed node**: Is being initialized through Ansible

Ansible is agentless, meaning it only needs to be installed on the control node. Managed nodes should only have Python and SSH installed, as Ansible modules are essentially Python scripts transmitted and executed over SSH.

## Setting up the Managed Node
As Python already comes pre-installed, all we need is to setup SSH. First download the SSH server:

```shell
sudo apt install openssh-server
```

Connections will use the same password as your login password. We can use public key authentication instead, which is quicker and safer. This bypasses the need to input your password every time, while also being significantly safer, because nobody can access your server unless they have the corresponding private key. It's a win-win!

First, go to your control node (which will initiate SSH connections) and copy your public key from `~/.ssh`over to the managed node's `~/.ssh/authorized_keys` file:

```shell
ssh-copy-id <managed_node_username>@<managed_node_ip>
```

After running this, we can now connect to the server without using the password:

```shell
ssh <managed_node_username>@<managed_node_ip>
```

At this point, the password still works as an alternative authentication method. To only allow authorized keys to connect, edit the managed node's config:

```shell
sudo nano /etc/ssh/sshd_config
```

Then, find and set these values
```
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
```

Finally, restart SSH server:

```shell
sudo systemctl restart ssh
```

## Control Node

First, you need to install Ansible. To ensure you get the latest version, install it through pipx. Unlike pip which is mostly for (but not limited to) installing dependencies, pipx is a way to install applications that rely on Python in their own isolated environment.

To install pipx, simply use your package manager:

```shell
sudo apt update
sudo apt install pipx
```

After that, install Ansible:

```shell
pipx install --include-deps ansible
```

> [!TIP]
> If you're using VS Code , optionally install Ansible Lint, as well as the [Ansible extension](https://marketplace.visualstudio.com/items?itemName=redhat.ansible)
> ```shell
> pipx install ansible-lint
> ```
> 
> Also, press `F1`, type "interpreter" and select `Python: Select Interpreter`. You want to enter a new interpreter path with Ansible's copy of Python (remember that each app has its own environment). To get this path, use the following command:
> 
> ```shell
> pipx list
> ```
> ```
> venvs are in /home/${USER}/.local/share/pipx/venvs
> ```
> In my case, Ansible's Python is under `/home/${USER}/.local/share/pipx/venvs/ansible/bin/python`, so I use that as the interpreter


Also install some packages that are needed by shell scripts:
```shell
sudo apt install jq python3-bcrypt
```


## Tailscale
In order to register our node into the Tailnet through auth keys, our script needs Go. Follow the official instructions. The command should look something like this:

```shell
#Download
wget https://go.dev/dl/go1.27.4.linux-amd64.tar.gz

#Cleanup previous installation, if it exists
sudo rm -rf /usr/local/go

#Unzip + cleanup
sudo tar -C /usr/local -xzf go1.27.4.linux-amd64.tar.gz
rm go1.27.4.linux-amd64.tar.gz

#Add to path
echo 'export PATH=/usr/local/go/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

#Verify installation
go version
```

............

For secrets to work, 


# Why

### Why make a home server

Besides, working on a home server is fun! You get to deploy all these cool apps that you can use in your everyday life. Especially for those that have an Android equivalent, it really makes your device feel like a power tool.

### Why use Docker and Ansible

