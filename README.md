# 💻 Home Server

This repository maintains the setup of my personal home server. For the deployment of nearly every application, **Docker** is used, while **Ansible** helps orchestrate the entire setup process. The majority of applications in this repository fall under **FOSS (Free and Open Source Software)**.

Access to the server is achieved through port forwarding, using a free **No-IP** domain that points directly to a public IP address (outside CGNAT) and automatically renews if needed. To make provision for strict firewall rules, primarily from the client network, **Tailscale** is also configured, providing an alternative and more secure connection method, which also helps bypass CGNAT if it ever became necessary. Certain sensitive programs, like **remote desktop**, can also exclusively be accessed through Tailscale. As we are restricted to free domains, subdomains are not available and for every app we need to explicitly provide a port in the URL. All apps run behind a **Caddy reverse proxy** to achieve encrypted traffic through **HTTPS** with minimal setup and automatic SSL certificate provisioning.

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
| Motherboard | PEGATRON CORPORATION D15B |

# 📚 Contained Apps & Personal Use Cases

In this section, I list every app present on the server, mostly in order of inclusion, and explain my reasoning behind its inclusion. This part does not go into how to setup these apps. For that, refer to the Setup section.

# Caddy

<p align="left">
  <img src="README_ASSETS/caddy_alt.png" width="30%" />
</p>

The reverse proxy is the cornerstone of any good home server, as all traffic passes through it for SSL encryption before being directed to the correct Docker container. Caddy is particularly good for this, as it is undoubtedly the simplest reverse proxy available.

When installed through Docker, Caddy gets its own custom bridge network. All other Docker container must be in this network, in addition to any other potential networks, so that Caddy can access their ports without explicit publishing. For every app behind the reverse proxy, Caddy simply has to publish and forward the respective port. This comes with several benefits:

- It ensures that unencrypted traffic isn't possible
- The number of listening ports is minimized
- If two containers listen to the same port, they are treated as different hosts in the Caddy network and there is no conflict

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

While No-IP is one way to gain access to your server, Tailscale also offers free domains, and has the additional benefit of bypassing CGNAT and firewalls. This is achieved through your own private network, called a "Tailnet", that only your Tailscale account can access through a VPN connection, and which gives each of your devices a designated, never-changing IP and domain. This means you have direct access to all devices within the Tailnet, so you can access the server without the need to expose public ports on your router. This makes it an ideal choice for applications that require an extra level of security.

Tailscale is completely free for personal use. Also note that for every container, you can use both Tailscale and NoIP domains for access, or only use one of them, depending on your needs. There are no restrictions, as Tailscale creates its own separate network interface for exclusively routing VPN traffic.

## Syncthing

<p align="left">
  <img src="README_ASSETS/syncthing.png" width="37%" />
</p>

This was the first proper app I added to the server. It works on all OSes as a web app, and even has an [Android equivalent](https://f-droid.org/packages/com.github.catfriend1.syncthingfork/). I use it for the following:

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

Immich is a private Google Photos replacement. It allows you to create albums of your photos from external folders or to upload photos on demand. It supports a lot of the features you'd expect, like a map, highlights, search filters, detailed metadata, custom album thumbnails, an editor and a modern UI. It also has some cool machine learning features, like facial recognition, that I don't personally use because they will fry my server. I am really happy with it, even if videos don't really work over my slow connection.

## Actual Budget
<p align="left">
  <img src="README_ASSETS/actual.png" width="40%" />
</p>

A few months ago, I noticed I had spent an unusual amount of money, all in one month. And the weirdest thing was, I couldn't even tell where it went. That's when I found out about Actual. 

Actual Budget is an app for managing your finances. By default it uses [envelope budgeting](https://actualbudget.org/docs/getting-started/envelope-budgeting/), meaning that you create a  budget at the start of each month to distribute your available funds across multiple spending categories (envelopes), depending on how much you're willing to spend in each one (e.g. groceries). Depending on your real expenses on each category, you may either overspend and cover the "debt" from next month's total available money, or let excess money accumulate on that envelope, to spend the following months. Any income within the month can either be used to extend the envelope limits, or to be held for next month's budget, allowing you to build a buffer over time.

Now forget about all of that, as I'm personally using it as a glorified Excel sheet.

I definitely want to use it for its intended purpose eventually. But for now, I use [tracking budgeting](https://actualbudget.org/docs/getting-started/tracking-budget/) and mainly just input transactions as they come, to categorize expenses. In addition to this, I also made a tiny Node.js server that accepts bank notifications and creates new Actual transactions. It categorizes the transaction automatically based on the payee information. The notifications are sent from Android to the server through Macrodroid, which also creates a small UI for selecting the purchase category, in case the payee hasn't appeared before. This makes the entire process require minimal user interaction, without necessarily connecting your bank to Actual.

With all that, the answer to my original question was actually rather boring. It was just the vending machine... Be careful out there, those small things can add up!

## Ntfy
<p align="left">
  <img src="README_ASSETS/ntfy.png" width="10%" />
</p>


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
<p align="left">
  <img src="README_ASSETS/stirling.png" width="30%" />
</p>

Using online tools for PDF-related operations, like concatenation, OCR and image-to-PDF conversions or vice versa, can often be a privacy risk. Stirling PDF is an open-source alternative that combines all these tools into a convenient website. It has over 50 such tools, like editing, compressing, cropping, rotating, signing, redacting, security features (e.g. password protection) and many more.

## FreshRSS
<p align="left">
  <img src="README_ASSETS/freshrss.png" width="40%" />
</p>

I'm self-hosting the news. Because when you start self-hosting, apparently you have to do it for everything.

Fresh-RSS is a self-hosted RSS aggregator. You simply give the website URL, and if it has a valid RSS feed, it detects it automatically and creates a subscription. You can organize your feeds into various categories, depending on the type of news. I thought it could get me to be more interested about the news, as it requires more active participation than something like Google News.

You can also use an [Android app](https://freshrss.github.io/FreshRSS/en/users/06_Mobile_access.html#access-via-mobile-app) to get the articles on your phone too. I'm personally using FeedMe, with the Google Reader API.

## Find My Device

<p align="left">
  <img src="README_ASSETS/fmd.png" width="28%" />
</p>

Apparently I need Docker to stop misplacing my phone, too.

FMD is an open-source alternative to Google's "Find Hub"

It uses UnifiedPush (with something like Ntfy as the push server) as a wake-up mechanism, then sends commands that help track your phone, like location reporting on an OpenStreetMap map, ringing and photo taking.

 It also gives access to the flashlight, the bluetooth and "do not disturb" settings and even allows you to factory reset your device.


## IT-Tools
<p align="left">
  <img src="README_ASSETS/it-tools.png" width="40%" />
</p>

Similarly to Stirling PDF, I wanted to find a private alternative to various other tools I'm using, like text comparison, JSON formatting, regex testing and more. IT-Tools is such a toolbox, targeted towards developers and IT professionals. 


## Forgejo
<p align="left">
  <img src="README_ASSETS/forgejo.svg" width="30%" />
</p>

I think you reach the point of no return when you start self-hosting GitHub itself.

Sometimes I work on private projects, or use git for other jobs, and I don't want to clutter my GitHub profile with private repos and false contributions. This is where Forgejo comes in. I personally use it as a GitHub-like frontend for bare repos.

It also supports most of the features you'd expect from a typical software forge, like  collaborative features, project management, automation through Actions (CI/CD), webhooks and more.

## Old Projects
<p align="left">
  <img src="README_ASSETS/movfast.png" width="50%" />
</p>

I also host some of my university projects that relied on a backend server. These are not meant to run at all times. They're only here for testing purposes and as a cool trick, in case I ever want to see them run again.

- [**Movfast**](https://github.com/PKalozoumis/MOVFAST-CEID-SOFTWARE-ENGINEERING-2024): Design and implementation of an Android application for vehicle rentals and taxi services
- [**Web Project**](https://github.com/PKalozoumis/CEID-WEB-PROJECT-2023): Volunteer coordination platform for natural disasters in HTML/CSS/JS and Node.js 

# How to Setup
This section describes everything you need to know to get the server running.

First, clone this repository and enter the directory:

```shell
git clone https://github.com/PKalozoumis/ansible-home-server.git

cd ansible-home-server
```

## About Ansible
Ansible has two node types:
- **Control node**: Sends Ansible commands to initialize some other machine
- **Managed node**: Your server or VM, where all the apps will run. Is being initialized through Ansible

Ansible is agentless, meaning it only needs to be installed on the control node. Managed nodes should only have Python and SSH installed, as Ansible modules are essentially Python scripts transmitted and executed over SSH.

## Setting up the Managed Node
As Python already comes pre-installed in most Linux distributions, all we need is to setup SSH. First download the SSH server:

```shell
sudo apt install openssh-server
```

Connections will use the same password as your login password. We can use public key authentication instead, which is quicker and safer. This bypasses the need to input your password every time, while also being significantly safer, because nobody can access your server unless they have the corresponding private key. It's a win-win!

First, go to your control node (which will initiate SSH connections) and copy your public key from `~/.ssh`over to the managed node's `~/.ssh/authorized_keys` file using this command:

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

## Setting up Ansible on the Control Node

First, you need to install Ansible. To ensure you get the latest version, install it through pipx. Unlike pip which is mostly for (but not limited to) installing dependencies, pipx is a way to install entire applications that rely on Python, in their own isolated environment.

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
sudo apt install jq python3-bcrypt micro
```
- `micro` is used when running `make edit` to edit the `secrets.yml` file, as it's a very convenient terminal-based editor
- `jq` is used by the `tailscale-keygen.sh` script to easily parse the Tailscale API's JSON output
- `bcrypt` is used to hash passwords for Ntfy, as it expects them pre-hashed

## Go
In order to register our manages node into the Tailnet through auth keys, our script needs Go. Follow the [official instructions](https://go.dev/doc/install). The command should look something like this:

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

## NoIP
To setup a [NoIP](https://www.noip.com/) domain, first create an account. After that, go to the [dashboard](https://my.noip.com/) and create a hostname:

<p align="center">
  <img src="README_ASSETS/guide-noip-1.png" width="80%" />
</p>

Setup your domain:

<p align="center">
  <img src="README_ASSETS/guide-noip-2.png" width="80%" />
</p>

<p align="center">
  <img src="README_ASSETS/guide-noip-3.png" width="80%" />
</p>

Ignore the current value of your IP, as this will change.

Now you need to create a group for your domain. From the dashboard, go to `DDNS & Remote Access > DDNS Keys` and click on `Add Group`:
<p align="center">
  <img src="README_ASSETS/guide-noip-4.png" width="80%" />
</p>

Add your hostname inside the group and `Create`. This will give you a `Username/Email` and `Password`. Keep these values for later, and don't lose the password, as it will not be shown again.

## Tailscale
To get our own VPN network, we need to create a Tailscale account by going to the [Tailscale website](https://tailscale.com/). After that, install it **on the control node only** by running the following:
```shell
curl -fsSL https://tailscale.com/install.sh | sh
```
To start Tailscale, run the following command, click on the generated authentication link and login.
```shell
sudo tailscale up
```

If you want to stop it:
```shell
sudo tailscale down
```

In case you ever want to uninstall it entirely in the future:
```shell
sudo apt purge -y tailscale && \
sudo rm /etc/apt/sources.list.d/tailscale.list && \
sudo apt update && \
sudo rm -rf /var/lib/tailscale
```

Going to the [Tailnet Admin page](https://console.tailscale.com/admin/machines) shows you all devices in your Tailnet, along with their addresses. Click on the little downward arrow next to the IP to get other representations of your address. We are interested in the one ending with `.<ID>.ts.net`. This is your [Tailnet name](https://tailscale.com/docs/features/magicdns), and makes up the second half of each device's domain name, the first one being the machine name.

> [!TIP]
> Due to the predictability of the domain names, you can already know what name your managed node/server/VM will get through Ansible. If your device's name is `myserver`, its Tailscale domain will be `myserver.<ID>.ts.net`

Even if Tailscale uses its own encryption, the browser still expects an HTTPS certificate. At this point, if you use the Tailscale domain in Caddy, you will get a `This site can’t be reached` error and the following message in Caddy logs:
```
{
  "level": "error",
  "ts": 1798655866.2925687,
  "logger": "tls.obtain",
  "msg": "will retry",
  "error": "[REDACTED.ts.net] Obtain: [REDACTED.ts.net] solving challenge: [REDACTED.ts.net]: [REDACTED.ts.net] authorization failed: HTTP 400 urn:ietf:params:acme:error:dns - DNS problem: NXDOMAIN looking up A for [REDACTED.ts.net] - check that a DNS record exists for this domain; DNS problem: NXDOMAIN looking up AAAA for [REDACTED.ts.net] - check that a DNS record exists for this domain (ca=https://acme-staging-v02.api.letsencrypt.org/directory)",
  "attempt": 2,
  "retrying_in": 120,
  "elapsed": 69.016221228,
  "max_duration": 2592000
}
```

To [get Caddy to issue Tailscale certificates](https://tailscale.com/blog/caddy), you need to enable HTTPS certificates by going to the [Admin page](https://console.tailscale.com/admin/dns)

<p align="center">
  <img src="README_ASSETS/guide-tailscale-1.png" width="80%" />
</p>

Now everything should work without issue.

For completeness, know that Tailscale only allows the root user to issue certificates. As we're running Caddy through Docker, it already runs as root. However, if you were running it as a service, you'd have to edit `/etc/default/tailscaled` and add `TS_PERMIT_CERT_UID=caddy` in it.

## Tailscale API
To register managed nodes to the Tailnet without the need for interactive install, we need to generate an [auth key](https://tailscale.com/docs/features/access-control/auth-keys). You can easily go to the [Keys section](https://console.tailscale.com/admin/settings/keys) of the Tailscal Admin page and create a reusable auth key there. After this, registering is as simple as:
```shell
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --auth-key="tskey-abcdef1234"
```

But what if we could generate them programmatically?

This is possible by using the Tailscale API. But in order to get access tokens for it, we need an [OAuth client](https://tailscale.com/docs/features/oauth-clients). Each OAuth client is scoped, meaning that it hands out tokens with specific permissions, only for specific APIs. Using these clients, we can request a temporary (expires after an hour) access token for any of Tailscale's APIs.

To authenticate yourself and get an access key, you need **trust credentials** for that client, consisting of a **client_id** and **client_secret**. After that, it's as simple as making a typical HTTP POST request to `https://api.tailscale.com/api/v2/oauth/token` with these as the payload. But this is not important right now.

To create an OAuth client, go to the [Trust Credentials](https://console.tailscale.com/admin/settings/trust-credentials) page. As we are using two APIs in our playbook, we will create two clients:
- A client of scope `devices:core:read`, allowing us to access `https://api.tailscale.com/api/v2/tailnet/-/devices` for listing all devices that are currently in the Tailnet. 

- A client of scope `auth_keys`, allowing us to run the `get-authkey` utility. 

But before we create the clients, we need to create a [tag](https://console.tailscale.com/admin/acls/visual/tags). Just fill in the name field with anything and hit create. Remember the full tag name for later e.g. `tag:name`

Now back to the trust credentials page, create two new OAuth clients:
- For the first one, go to `Devices > Core` and enable  the  `Read` permission
- For the second one, go to `Keys > Auth Keys`, enable `Read`/`Write` permissions and give an option. Here, you also need to give the tag from earlier.

Remember the IDs and secrets for both of these clients, as well as the tag.

## Ansible inventory
When running Ansible, you need to give it an inventory file, in which you provide a list of IPs that fall under a specific label. We can then use this in our playbook to tell Ansible which machines to apply these changes to.

To create the inventory, simply rename `inventory.ini.template` into `inventory.ini` and put your server's LAN IP inside:
```ini
[server_vm]
192.168.1.2
```

## Config
The config is where you specify each application's public port, as well as adjust various other settings. Below we describe some important keys:
- **user**: The username of your server's main user. The user must already exist
- **domain**: Your NoIP domain (the Tailscale domain is gathered automatically)
- **use_noip_domain**: Enable NoIP domain in Caddy
- **use_tailscale_domain**: Enable Tailscale domain in Caddy
- **noip.check_interval**: Period for refreshing NoIP domain
- **tailscale.tags**: Your **full** Tailscale tag from the "Tailscale API" step
- **profile_pic**: Turns your server's login icon into a tomato

## Sudo Password and Secrets 
For pretty much the entirety of its operation, our Ansible playbook uses elevated privileges (sudo). This means it needs the sudo password of our **managed node user**. One way to solve this is by calling Ansible with `--ask-become-pass` and type the password every time.

Yeah no that's not happening.

The other way is to use the `ansible_become_password` variable, by hiding it inside an (optionally) encrypted  file and referencing that file through `vars_files`. This is possible through Ansible vaults.

First, go inside the `secret` directory, delete the existing `sudo-password-secret.yml` file and remove the `.template` extension from `sudo-password-secret.yml.template`:
```shell
cd secret
rm sudo-password-secret.yml
mv sudo-password-secret.yml.template sudo-password-secret.yml
```

Edit the file with your sudo password and encrypt it with Ansible vault. You will be prompted for a vault password. **Do not lose it**:

```shell
ansible-vault encrypt sudo-password-secret.yml
```

Now rename the `vault_pass.txt.template` plaintext file into `vault_pass.txt` and put the vault password you just used inside. We can then refer to this file using the `--vault-password-file` argument when running Ansible to automatically decrypt any vaults we have.

Finally, we need a second vault for all our apps' secrets, like passwords. Just do the same things as before:
```shell
cd secret
rm secrets.yml
mv secrets.yml.template secrets.yml
```

It is important that you encrypt this file with the same vault password as before:
```shell
ansible-vault encrypt secrets.yml
```

Most of the values in this file are self-explanatory; simply come up with some usernames and passwords for each app. Some notable values:
- **tailscale.auth_id**: The client ID of the `auth_keys` Tailscale OAuth client
- **tailscale.auth_secret**: The client secret of the `auth_keys` Tailscale OAuth client
- **tailscale.device_id**: The client ID of the `devices` Tailscale OAuth client
- **tailscale.device_secret**: The client secret of the `devices` Tailscale OAuth client
- **actual_notif.api_key**: Essentially another password of your choosing, but for accessing my custom Actual Notification service. It's the value that goes in the `Authorization: Bearer <api>` header 
- **freshrss.api_password**: Password that will be used by the Google Reader API to connect your Android device to FreshRSS. Essentially, **this takes the role of your password in the Android app**.

## Reserved IP and Port Forwarding (NoIP)

If you're using NoIP, not only does your home need a static IP, but your computer inside the LAN does too, otherwise the router won't know where to forward requests. Find your network's gateway (usually something like 192.168.1.1) and enter the admin interface. This step can vary depending on the manufacturer.

Once there, you first want to go LAN settings and add a reserved IP. It can be anything you want, as long as it's within the subnet.

Also, we need to make our applications' ports public on the home router. This is called "Port Forwarding", and is usually somewhere under "Advanced Settings". For each Docker container, simply give:
  - Your server's LAN IP
  - A public port, that the outside world sees
  - A private port, that the server is listening on for that specific app
  
In my Ansible setup, it is a good idea to keep public and private ports the same.

> [!WARNING]
> Caddy needs public access to port 443 to issue a certificate for your NoIP domain, so you need to expose that port as well. If you're using only Tailscale, you won't encounter this issue. 

# How to Run
I made a file to allow for quicker execution of the playbook. Simply run the following:
```shell
make
```

To edit your `secrets.yml` file:
```shell
make edit
```

# Why

### Why make a home server

Besides, working on a home server is fun! You get to deploy all these cool apps that you can use in your everyday life. Especially for those that have an Android equivalent, it really makes your device feel like a power tool.

### Why use Docker and Ansible

