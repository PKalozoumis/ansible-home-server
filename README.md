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

When installed through Docker, Caddy gets its own custom bridge network. All other Docker container must be in this network, in addition to any other networks they are potentially part of, so that Caddy can access their ports without explicit publishing. This ensures that unencrypted traffic isn't possible and the number of listening ports is minimized. For every app behind the reverse proxy, Caddy must publish and forward the respective port.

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

As previously mentioned, I was doing my mandatory military service when working on this a server, and had a great time!

Maybe too great of a time. 

After a month in my new base, I noticed I had spent an unusual amount of money. And my main question was "where did it even go?". That's when I found out about Actual. 

....

In addition to this, I also made a tiny Node.js server that accepts bank notifications and creates a new Actual transaction. The notifications are sent from Android to the server through a Macrodroid macro, which also creates a small UI for selecting the purchase category, in case the payee hasn't appeared before. This makes the entire process require minimal user interaction, without necessarily connecting your bank to Actual. The script is available

With all that, the answer to my original question was actually rather boring. It was just the vending machine...


## Ntfy

This is a way to send push notifications directly to your phone to notify you about certain events. It also doubles as a UnifiedPush server and distributor

## Stirling PDF

## FreshRSS
<p align="left">
  <img src="README_ASSETS/freshrss.png" width="40%" />
</p>

I'm self-hosting the news. Because when you start self-hosting, apparently you have to do it for everything.

## Find My Device

<p align="left">
  <img src="README_ASSETS/fmd.png" width="28%" />
</p>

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

## Setting up a VM (optional)
Before fully transitioning to Ansible in my normal server, I tested everything on a virtual machine. In this section I describe how you can setup a similar VM. The main challenge is getting network interfaces to work, as we want our VM to have internet access, while also having a static IP we can access through the same physical computer. You could use a Bridged adapter, but I went with the NAT + Host-only Adapter approach because it works regardless of which network the host is connected to, and the host-only connection remains available even when the host has no network connection.

First, get an Ubuntu Ubuntu 24.04.5 LTS image from the [official releases page](https://releases.ubuntu.com/noble/). Scroll down to `ubuntu-24.04.5.1-desktop-amd64.iso`. Then, [download Virtual Box](https://www.virtualbox.org/wiki/Downloads) by choosing the correct installer for your platform.

To create a new VM, go to `Machine > New...`.  You can skip unattended installation for now.

<p align="center">
  <img src="README_ASSETS/neooo.png" width="80%" />
</p>


Specify the memory and number of cores you want. Here I gave the same specs as the physical server:

<p align="center">
  <img src="README_ASSETS/vm_hardware.png" width="80%" />
</p>

For the disk, an initial size of 25 GB is sufficient for everything we're installing. If more space is needed, the size will grow dynamically:

<p align="center">
  <img src="README_ASSETS/vm_disk.png" width="80%" />
</p>

Click "Finish". You should now be seeing the created VM. Do not turn it on yet!

Now go into the Network tab in the main menu and create a new host-only adapter by clicking on "Create". This will be used to give the VM a static IP. Keep the default settings (manually configured adapter, with no DHCP). Keep the gateway (`192.168.134.1`) and network mask (`255.255.255.0`) for later:

<p align="center">
  <img src="README_ASSETS/vm_net1.png" width="50%" />
</p>

Now go back to the main menu and select your created VM. Then click on `Settings > Network`. Here, we want to enable the first two adapters. The first one is attached to host-only, and uses the adapter we just created. The second one is NAT and is used for internet access:

<p align="center">
  <img src="README_ASSETS/vm_net2.png" width="80%" />
</p>
<p align="center">
  <img src="README_ASSETS/vm_net3.png" width="80%" />
</p>

Now start the VM and install Ubuntu like normal. This may take some time.

After if boots, we will continue setting up the static IP. First, run the following command, which gives the result shown below. Notice how one of the connections is named after our custom interface:

```shell
nmcli connection show
```

```
NAME                UUID                                  TYPE      DEVICE 
netplan-enp0s8      9a683faa-2cc7-384f-9230-8beaf91f9f29  ethernet  enp0s8 
Wired connection 1  1b5ac6b0-476c-327b-a641-714785b0d4aa  ethernet  enp0s3 
lo                  9d3fd6f6-fbad-4c11-8658-b8b166771283  loopback  lo 
```

Modify that connection by setting a static IP. Remember our host's IP (`192.168.0.1`) and mask (`255.255.255.0`), as our new IP needs to be separate, but in the same subnet (`192.168.0.2`). Be really careful to not omit the `/24`:
```
sudo nmcli connection modify "Wired connection 1" \
  ipv4.method manual \
  ipv4.addresses 192.168.0.2/24 \
  ipv4.gateway ""
```

Finally, run the following:
```shell
sudo nmcli connection up "Wired connection 1"
```

```
Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/12)
```

To test that everything works, reboot your VM and check if you can use its browser like normal and that you can ping it from your host:
```shell
ping 192.168.0.2
```

### Guest Additions (optional)
At this point, you can optionally install "Guest Additions", which allow for fullscreen and bidirectional clipboard. First, you must install the following dependencies:

```shell
sudo apt install tar bzip2 build-essential dkms linux-headers-$(uname -r)
```

For Guest Additions go to the top of the window, into `Devices > Insert Guest Additions CD image...` and a disk icon should pop up on the taskbar. Click on it, then "Run Software" and input your password. 

After it installs, reboot. Then, go to View at the top of the window and press, "Auto-resize Guest Display" **twice**, until its icon appears ticked and the VM takes up the full window, like a normal application. That's how you know that Guest Additions was installed successfully.

Now you can continue from the rest of the managed node setup as if it were a normal machine.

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
sudo apt install jq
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

## NAT and Firewall (for VM)
One of the biggest problem I encountered when using the VM on a Windows host was with certificate errors regarding the No-IP domain (Tailscale works out of the box):

```shell
docker logs caddy
```

If you cannot connect to the default site and the Caddy logs mention something about a failed ACME challenge, which is used to get a Let's Encrypt certificate, then this is most likely a firewall problem, as this challenge needs a public 443 port to succeed.

- Make sure you have set up port forwarding correctly on your router.

- Go to the NAT interface we set up before in Virtual Box and set up a port forwarding rule for 443

<p align="center">
  <img src="README_ASSETS/firewall.png" width="60%" />
</p>

- For good measure, ensure that the 443 port is permitted on Windows Defender Firewall

- 💣 Now here's the catch: also make sure your LAN profile is set to **Private**, otherwise nothing will work, no matter how many new firewall rules you add. This is because of the strict rules that Windows applies to public networks, which it erroneously classified my network as. Run the following on an Administrator instance of PowerShell:
```ps
Get-NetConnectionProfile
```
```
Name                     : .......
InterfaceAlias           : Wi-Fi
InterfaceIndex           : .......
NetworkCategory          : Public (THIS IS BAD)
```
```ps
Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private
```
```
Name                     : .......
InterfaceAlias           : Wi-Fi
InterfaceIndex           : .......
NetworkCategory          : Private (this is good)
```

# Why

### Why make a home server

Besides, working on a home server is fun! You get to deploy all these cool apps that you can use in your everyday life. Especially for those that have an Android equivalent, it really makes your device feel like a power tool.

### Why use Docker and Ansible

