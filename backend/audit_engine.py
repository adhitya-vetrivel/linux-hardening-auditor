import re
from typing import Dict, List, Tuple


FILE_TYPE_MAP = {
    "sshd_config": "sshd_config",
    "passwd": "passwd",
    "shadow": "shadow",
    "sudoers": "sudoers",
    "sysctl.conf": "sysctl",
    "fstab": "fstab",
    "login.defs": "login_defs",
    "auditd.conf": "auditd",
    "ufw": "ufw",
    "iptables": "iptables",
}


def detect_file_type(filename: str) -> str:
    name = filename.lower().strip()
    for key, val in FILE_TYPE_MAP.items():
        if key in name:
            return val
    if "ssh" in name:
        return "sshd_config"
    if "passwd" in name:
        return "passwd"
    if "shadow" in name:
        return "shadow"
    if "sudo" in name:
        return "sudoers"
    if "sysctl" in name:
        return "sysctl"
    if "fstab" in name:
        return "fstab"
    if "login.defs" in name or "logindefs" in name:
        return "login_defs"
    if "audit" in name:
        return "auditd"
    if "ufw" in name:
        return "ufw"
    if "iptables" in name or "firewall" in name:
        return "iptables"
    return "unknown"


def parse_config(content: str) -> Dict[str, str]:
    config = {}
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if "=" in line:
            key, _, value = line.partition("=")
            config[key.strip()] = value.strip()
        elif " " in line:
            parts = line.split(None, 1)
            if len(parts) == 2:
                config[parts[0].strip()] = parts[1].strip()
    return config


def parse_sshd_config(content: str) -> Dict[str, str]:
    config = {}
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(None, 1)
        if len(parts) == 2:
            config[parts[0]] = parts[1]
    return config


def parse_passwd(content: str) -> List[Dict[str, str]]:
    users = []
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(":")
        if len(parts) >= 7:
            users.append({
                "username": parts[0],
                "password_hash": parts[1],
                "uid": parts[2],
                "gid": parts[3],
                "home": parts[5],
                "shell": parts[6],
            })
    return users


def parse_shadow(content: str) -> List[Dict[str, str]]:
    entries = []
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(":")
        if len(parts) >= 8:
            entries.append({
                "username": parts[0],
                "password_hash": parts[1],
                "last_changed": parts[2],
                "min_age": parts[3],
                "max_age": parts[4],
                "warn": parts[5],
                "inactive": parts[6],
                "expire": parts[8] if len(parts) > 8 else "",
            })
    return entries


def check_sshd(content: str) -> List[dict]:
    findings = []
    config = parse_sshd_config(content)

    root_login = config.get("PermitRootLogin", "yes").lower()
    if root_login in ("yes", "without-password", "prohibit-password"):
        findings.append({
            "category": "SSH",
            "title": "Root login enabled",
            "severity": "critical",
            "description": "PermitRootLogin is set to '{}'. Direct root login over SSH is a major security risk.".format(root_login),
            "affected_config": "PermitRootLogin {}".format(root_login),
            "recommendation": "Set PermitRootLogin to 'no' in sshd_config. Use a regular user and sudo instead.",
        })
    else:
        findings.append({
            "category": "SSH",
            "title": "Root login disabled",
            "severity": "pass",
            "description": "PermitRootLogin is properly set to 'no'.",
            "affected_config": "PermitRootLogin {}".format(root_login),
            "recommendation": "",
        })

    passwd_auth = config.get("PasswordAuthentication", "yes").lower()
    if passwd_auth == "yes":
        findings.append({
            "category": "SSH",
            "title": "Password authentication enabled",
            "severity": "high",
            "description": "PasswordAuthentication is enabled. This makes SSH susceptible to brute-force attacks.",
            "affected_config": "PasswordAuthentication {}".format(passwd_auth),
            "recommendation": "Use SSH keys for authentication and set PasswordAuthentication to 'no'.",
        })
    else:
        findings.append({
            "category": "SSH",
            "title": "Password authentication disabled",
            "severity": "pass",
            "description": "PasswordAuthentication is disabled. SSH keys are required.",
            "affected_config": "PasswordAuthentication {}".format(passwd_auth),
            "recommendation": "",
        })

    protocol = config.get("Protocol", "2")
    if protocol != "2":
        findings.append({
            "category": "SSH",
            "title": "Deprecated SSH protocol version",
            "severity": "high",
            "description": "SSH Protocol version {} is deprecated and insecure.".format(protocol),
            "affected_config": "Protocol {}".format(protocol),
            "recommendation": "Ensure Protocol 2 is used. Remove the Protocol directive entirely as version 2 is the default in modern OpenSSH.",
        })

    max_auth = config.get("MaxAuthTries", "6")
    try:
        if int(max_auth) > 4:
            findings.append({
                "category": "SSH",
                "title": "MaxAuthTries too high",
                "severity": "medium",
                "description": "MaxAuthTries is set to {}. Values above 4 increase brute-force risk.".format(max_auth),
                "affected_config": "MaxAuthTries {}".format(max_auth),
                "recommendation": "Set MaxAuthTries to 3 or 4 to limit brute-force attempts.",
            })
    except ValueError:
        pass

    allow_users = config.get("AllowUsers", "")
    if not allow_users:
        findings.append({
            "category": "SSH",
            "title": "No AllowUsers directive",
            "severity": "medium",
            "description": "No AllowUsers directive is configured. All system users with valid shells can attempt SSH login.",
            "affected_config": "# AllowUsers not set",
            "recommendation": "Add an AllowUsers directive to restrict SSH access to specific users.",
        })
    else:
        findings.append({
            "category": "SSH",
            "title": "AllowUsers configured",
            "severity": "pass",
            "description": "SSH access is restricted to specific users via AllowUsers.",
            "affected_config": "AllowUsers {}".format(allow_users),
            "recommendation": "",
        })

    empty_pw = config.get("PermitEmptyPasswords", "no").lower()
    if empty_pw == "yes":
        findings.append({
            "category": "SSH",
            "title": "Empty password login allowed",
            "severity": "critical",
            "description": "PermitEmptyPasswords is enabled, allowing login with empty passwords.",
            "affected_config": "PermitEmptyPasswords {}".format(empty_pw),
            "recommendation": "Set PermitEmptyPasswords to 'no'.",
        })

    x11 = config.get("X11Forwarding", "no").lower()
    if x11 == "yes":
        findings.append({
            "category": "SSH",
            "title": "X11 forwarding enabled",
            "severity": "low",
            "description": "X11Forwarding is enabled. This increases the attack surface if X11 is not needed.",
            "affected_config": "X11Forwarding {}".format(x11),
            "recommendation": "Disable X11Forwarding unless explicitly required.",
        })

    return findings


def check_passwd(content: str) -> List[dict]:
    findings = []
    users = parse_passwd(content)

    uid0_users = [u for u in users if u["uid"] == "0"]
    if len(uid0_users) > 1:
        findings.append({
            "category": "Passwords",
            "title": "Multiple UID 0 accounts",
            "severity": "critical",
            "description": "Multiple accounts have UID 0: {}. Only root should have UID 0.".format(
                ", ".join(u["username"] for u in uid0_users)
            ),
            "affected_config": "UID 0 accounts: {}".format(", ".join(u["username"] for u in uid0_users)),
            "recommendation": "Remove or change the UID of non-root accounts with UID 0.",
        })
    elif uid0_users:
        findings.append({
            "category": "Passwords",
            "title": "Single UID 0 account (root)",
            "severity": "pass",
            "description": "Only root has UID 0.",
            "affected_config": "root UID 0",
            "recommendation": "",
        })

    nologin_shells = ["/usr/sbin/nologin", "/bin/false", "/sbin/nologin", "/bin/nologin"]
    empty_pw_users = []
    for u in users:
        if u["password_hash"] in ("", "!", "!!", "*"):
            empty_pw_users.append(u["username"])

    if empty_pw_users:
        findings.append({
            "category": "Passwords",
            "title": "Accounts with empty/disabled passwords",
            "severity": "medium",
            "description": "Accounts with empty or disabled password hashes: {}".format(", ".join(empty_pw_users)),
            "affected_config": "Users: {}".format(", ".join(empty_pw_users)),
            "recommendation": "Ensure all active accounts have strong password hashes.",
        })

    system_shells = ["/bin/bash", "/bin/sh", "/bin/zsh", "/usr/bin/bash", "/usr/bin/sh"]
    interactive_users = [u for u in users if u["shell"] in system_shells]
    findings.append({
        "category": "Passwords",
        "title": "Interactive user accounts",
        "severity": "info",
        "description": "Found {} interactive user accounts with login shells.".format(len(interactive_users)),
        "affected_config": "Interactive users: {}".format(", ".join(u["username"] for u in interactive_users) if interactive_users else "none"),
        "recommendation": "Review interactive accounts regularly and remove unused ones.",
    })

    return findings


def check_shadow(content: str) -> List[dict]:
    findings = []
    entries = parse_shadow(content)

    for entry in entries:
        if entry["password_hash"] in ("", "!", "!!", "*"):
            continue

        max_age = entry.get("max_age", "99999")
        try:
            days = int(max_age)
            if days > 90:
                findings.append({
                    "category": "Passwords",
                    "title": "Password aging too lenient for {}".format(entry["username"]),
                    "severity": "medium",
                    "description": "Max password age for {} is {} days. Passwords should be changed periodically.".format(
                        entry["username"], days
                    ),
                    "affected_config": "Max age: {} days for {}".format(days, entry["username"]),
                    "recommendation": "Set PASS_MAX_DAYS to 90 or less in /etc/login.defs.",
                })
                break
        except ValueError:
            pass

    weak_hashes = []
    for entry in entries:
        pw = entry["password_hash"]
        if pw.startswith("$1$"):
            weak_hashes.append(entry["username"])

    if weak_hashes:
        findings.append({
            "category": "Passwords",
            "title": "Weak password hashing algorithm",
            "severity": "high",
            "description": "Users using MD5-based hashing ($1$): {}. MD5 is cryptographically weak.".format(", ".join(weak_hashes)),
            "affected_config": "Hash type: MD5 ($1$)",
            "recommendation": "Use SHA-512 ($6$) or yescrypt hashing. Update /etc/login.defs with ENCRYPT_METHOD SHA512.",
        })

    return findings


def check_sudoers(content: str) -> List[dict]:
    findings = []
    lines = content.splitlines()

    has_nopasswd = False
    has_all_all = False
    wildcard_rules = []

    for line in lines:
        line = line.strip()
        if not line or line.startswith("#"):
            continue

        if "NOPASSWD" in line:
            has_nopasswd = True
            wildcard_rules.append(line)

        if "ALL=(ALL:ALL) ALL" in line or "ALL=(ALL) ALL" in line:
            has_all_all = True

    if has_nopasswd:
        findings.append({
            "category": "Sudo",
            "title": "NOPASSWD sudo rules found",
            "severity": "high",
            "description": "Sudo rules with NOPASSWD allow privilege escalation without password verification.",
            "affected_config": "\n".join(wildcard_rules),
            "recommendation": "Remove NOPASSWD directives. Require password for sudo operations.",
        })
    else:
        findings.append({
            "category": "Sudo",
            "title": "No NOPASSWD rules found",
            "severity": "pass",
            "description": "All sudo operations require password authentication.",
            "affected_config": "",
            "recommendation": "",
        })

    if has_all_all:
        findings.append({
            "category": "Sudo",
            "title": "Unrestricted sudo access",
            "severity": "high",
            "description": "Users with ALL=(ALL:ALL) ALL have unrestricted root access.",
            "affected_config": "ALL=(ALL:ALL) ALL rule found",
            "recommendation": "Apply least-privilege principle. Grant only specific commands needed.",
        })

    return findings


def check_firewall_ufw(content: str) -> List[dict]:
    findings = []
    content_lower = content.lower()

    if "status: active" in content_lower:
        findings.append({
            "category": "Firewall",
            "title": "Firewall is active",
            "severity": "pass",
            "description": "UFW firewall is active and running.",
            "affected_config": "Status: Active",
            "recommendation": "",
        })

        if "default: deny" in content_lower or "default deny" in content_lower:
            findings.append({
                "category": "Firewall",
                "title": "Default deny policy",
                "severity": "pass",
                "description": "UFW default incoming policy is deny.",
                "affected_config": "Default deny incoming",
                "recommendation": "",
            })
        else:
            findings.append({
                "category": "Firewall",
                "title": "Default allow policy",
                "severity": "high",
                "description": "UFW default incoming policy may be set to allow.",
                "affected_config": "Default allow incoming",
                "recommendation": "Set default incoming policy to deny: ufw default deny incoming",
            })
    else:
        findings.append({
            "category": "Firewall",
            "title": "Firewall is inactive",
            "severity": "critical",
            "description": "UFW firewall is not active. The system has no network-level protection.",
            "affected_config": "Status: Inactive",
            "recommendation": "Enable UFW: ufw enable. Configure default deny incoming and allow specific services.",
        })

    return findings


def check_firewall_iptables(content: str) -> List[dict]:
    findings = []
    content_lower = content.lower()

    has_drop = "drop" in content_lower
    has_reject = "reject" in content_lower
    has_input_rules = "-A INPUT" in content or "-A input" in content_lower

    if has_input_rules and (has_drop or has_reject):
        findings.append({
            "category": "Firewall",
            "title": "iptables rules configured",
            "severity": "pass",
            "description": "iptables has INPUT chain rules with DROP/REJECT policies.",
            "affected_config": "INPUT chain rules found",
            "recommendation": "",
        })
    elif has_input_rules:
        findings.append({
            "category": "Firewall",
            "title": "iptables rules present but no DROP policy",
            "severity": "medium",
            "description": "iptables has rules but no clear DROP/REJECT policy in INPUT chain.",
            "affected_config": "INPUT rules without DROP/REJECT",
            "recommendation": "Add DROP or REJECT policy to INPUT chain: iptables -P INPUT DROP",
        })
    else:
        findings.append({
            "category": "Firewall",
            "title": "No iptables rules found",
            "severity": "critical",
            "description": "No iptables INPUT chain rules detected. System may be unprotected.",
            "affected_config": "No iptables rules",
            "recommendation": "Configure iptables rules or enable UFW.",
        })

    return findings


def check_sysctl(content: str) -> List[dict]:
    findings = []
    config = parse_config(content)

    ip_forward = config.get("net.ipv4.ip_forward", "0")
    if ip_forward != "0":
        findings.append({
            "category": "Kernel",
            "title": "IP forwarding enabled",
            "severity": "high",
            "description": "net.ipv4.ip_forward is enabled. This allows the system to route packets between networks.",
            "affected_config": "net.ipv4.ip_forward = {}".format(ip_forward),
            "recommendation": "Set net.ipv4.ip_forward = 0 unless this system is a router.",
        })
    else:
        findings.append({
            "category": "Kernel",
            "title": "IP forwarding disabled",
            "severity": "pass",
            "description": "IP forwarding is disabled.",
            "affected_config": "net.ipv4.ip_forward = 0",
            "recommendation": "",
        })

    aslr = config.get("kernel.randomize_va_space", "2")
    if aslr != "2":
        findings.append({
            "category": "Kernel",
            "title": "ASLR not fully enabled",
            "severity": "high",
            "description": "kernel.randomize_va_space is {}. Full ASLR (value 2) is recommended.".format(aslr),
            "affected_config": "kernel.randomize_va_space = {}".format(aslr),
            "recommendation": "Set kernel.randomize_va_space = 2 for full ASLR protection.",
        })
    else:
        findings.append({
            "category": "Kernel",
            "title": "ASLR fully enabled",
            "severity": "pass",
            "description": "Full Address Space Layout Randomization is enabled.",
            "affected_config": "kernel.randomize_va_space = 2",
            "recommendation": "",
        })

    core_dump = config.get("fs.suid_dumpable", "0")
    if core_dump != "0":
        findings.append({
            "category": "Kernel",
            "title": "Core dumps enabled for SUID programs",
            "severity": "medium",
            "description": "fs.suid_dumpable is set to {}. Core dumps from SUID programs may leak sensitive data.",
            "affected_config": "fs.suid_dumpable = {}".format(core_dump),
            "recommendation": "Set fs.suid_dumpable = 0 to prevent core dumps from SUID binaries.",
        })

    tcp_syn = config.get("net.ipv4.tcp_syncookies", "1")
    if tcp_syn != "1":
        findings.append({
            "category": "Kernel",
            "title": "TCP SYN cookies disabled",
            "severity": "medium",
            "description": "TCP SYN cookies are disabled, making the system vulnerable to SYN flood attacks.",
            "affected_config": "net.ipv4.tcp_syncookies = {}".format(tcp_syn),
            "recommendation": "Set net.ipv4.tcp_syncookies = 1.",
        })

    return findings


def check_fstab(content: str) -> List[dict]:
    findings = []
    lines = content.splitlines()

    for line in lines:
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) < 4:
            continue

        mount_point = parts[1]
        options = parts[3] if len(parts) > 3 else ""

        if "nosuid" not in options and mount_point not in ("/boot", "none", "swap"):
            findings.append({
                "category": "Filesystem",
                "title": "nosuid not set on {}".format(mount_point),
                "severity": "medium",
                "description": "Mount point {} does not have the nosuid option.".format(mount_point),
                "affected_config": "{} options: {}".format(mount_point, options),
                "recommendation": "Add 'nosuid' option to mount points to prevent SUID/SGID exploitation.",
            })

        if "noexec" not in options and mount_point in ("/tmp", "/var/tmp", "/dev/shm"):
            findings.append({
                "category": "Filesystem",
                "title": "noexec not set on {}".format(mount_point),
                "severity": "medium",
                "description": "Temporary mount point {} does not have the noexec option.".format(mount_point),
                "affected_config": "{} options: {}".format(mount_point, options),
                "recommendation": "Add 'noexec' option to {} to prevent binary execution.".format(mount_point),
            })

    return findings


def check_login_defs(content: str) -> List[dict]:
    findings = []
    config = parse_config(content)

    pass_max = config.get("PASS_MAX_DAYS", "99999")
    try:
        if int(pass_max) > 90:
            findings.append({
                "category": "Passwords",
                "title": "Password max age too long",
                "severity": "medium",
                "description": "PASS_MAX_DAYS is set to {} days. Passwords should expire within 90 days.".format(pass_max),
                "affected_config": "PASS_MAX_DAYS {}".format(pass_max),
                "recommendation": "Set PASS_MAX_DAYS to 90 or less.",
            })
    except ValueError:
        pass

    pass_min = config.get("PASS_MIN_DAYS", "0")
    try:
        if int(pass_min) < 1:
            findings.append({
                "category": "Passwords",
                "title": "Password min age not set",
                "severity": "low",
                "description": "PASS_MIN_DAYS is 0, allowing immediate password changes (potential for password cycling).",
                "affected_config": "PASS_MIN_DAYS {}".format(pass_min),
                "recommendation": "Set PASS_MIN_DAYS to at least 1.",
            })
    except ValueError:
        pass

    pass_len = config.get("PASS_MIN_LEN", "5")
    try:
        if int(pass_len) < 8:
            findings.append({
                "category": "Passwords",
                "title": "Minimum password length too short",
                "severity": "high",
                "description": "PASS_MIN_LEN is set to {} characters. Minimum 8 is recommended.".format(pass_len),
                "affected_config": "PASS_MIN_LEN {}".format(pass_len),
                "recommendation": "Set PASS_MIN_LEN to at least 8 characters.",
            })
    except ValueError:
        pass

    encrypt = config.get("ENCRYPT_METHOD", "")
    if encrypt and "SHA" not in encrypt.upper() and "YESCRYPT" not in encrypt.upper():
        findings.append({
            "category": "Passwords",
            "title": "Weak encryption method",
            "severity": "high",
            "description": "ENCRYPT_METHOD is set to {}. Use SHA-512 or yescrypt.".format(encrypt),
            "affected_config": "ENCRYPT_METHOD {}".format(encrypt),
            "recommendation": "Set ENCRYPT_METHOD SHA512 or YESCRYPT.",
        })

    umask = config.get("UMASK", "022")
    if umask not in ("027", "077"):
        findings.append({
            "category": "Passwords",
            "title": "Umask too permissive",
            "severity": "low",
            "description": "UMASK is set to {}. 027 or 077 is recommended for stricter permissions.".format(umask),
            "affected_config": "UMASK {}".format(umask),
            "recommendation": "Set UMASK to 027 or 077.",
        })

    return findings


def check_auditd(content: str) -> List[dict]:
    findings = []
    config = parse_config(content)

    enabled = config.get("enabled", "1")
    if enabled != "1":
        findings.append({
            "category": "Audit",
            "title": "Audit daemon disabled",
            "severity": "high",
            "description": "auditd is disabled. System activity is not being logged.",
            "affected_config": "enabled = {}".format(enabled),
            "recommendation": "Enable auditd: set enabled = 1 in auditd.conf.",
        })
    else:
        findings.append({
            "category": "Audit",
            "title": "Audit daemon enabled",
            "severity": "pass",
            "description": "auditd is enabled and logging system activity.",
            "affected_config": "enabled = 1",
            "recommendation": "",
        })

    log_file = config.get("log_file", "/var/log/audit/audit.log")
    if not log_file:
        findings.append({
            "category": "Audit",
            "title": "Audit log file not configured",
            "severity": "medium",
            "description": "No log file configured for auditd.",
            "affected_config": "log_file not set",
            "recommendation": "Set log_file to /var/log/audit/audit.log.",
        })

    return findings


def run_audit(files: Dict[str, str]) -> Tuple[List[dict], Dict[str, int]]:
    all_findings = []

    for file_type, content in files.items():
        if not content.strip():
            continue

        if file_type == "sshd_config":
            all_findings.extend(check_sshd(content))
        elif file_type == "passwd":
            all_findings.extend(check_passwd(content))
        elif file_type == "shadow":
            all_findings.extend(check_shadow(content))
        elif file_type == "sudoers":
            all_findings.extend(check_sudoers(content))
        elif file_type == "ufw":
            all_findings.extend(check_firewall_ufw(content))
        elif file_type == "iptables":
            all_findings.extend(check_firewall_iptables(content))
        elif file_type == "sysctl":
            all_findings.extend(check_sysctl(content))
        elif file_type == "fstab":
            all_findings.extend(check_fstab(content))
        elif file_type == "login_defs":
            all_findings.extend(check_login_defs(content))
        elif file_type == "auditd":
            all_findings.extend(check_auditd(content))

    if not all_findings:
        return all_findings, {"overall": 0, "total": 0, "passed": 0, "warnings": 0, "failed": 0}

    severity_weights = {
        "critical": 10,
        "high": 7,
        "medium": 4,
        "low": 2,
        "info": 1,
        "pass": 0,
    }

    total = len(all_findings)
    passed = sum(1 for f in all_findings if f["severity"] == "pass")
    critical = sum(1 for f in all_findings if f["severity"] == "critical")
    high = sum(1 for f in all_findings if f["severity"] == "high")
    medium = sum(1 for f in all_findings if f["severity"] == "medium")
    low = sum(1 for f in all_findings if f["severity"] == "low")
    info = sum(1 for f in all_findings if f["severity"] == "info")
    failed = critical + high

    max_penalty = total * 10 if total > 0 else 1
    actual_penalty = (
        critical * severity_weights["critical"]
        + high * severity_weights["high"]
        + medium * severity_weights["medium"]
        + low * severity_weights["low"]
        + info * severity_weights["info"]
    )

    if total > 0:
        score = max(0, min(100, round(100 * (1 - actual_penalty / max_penalty))))
    else:
        score = 0

    return all_findings, {
        "overall": score,
        "total": total,
        "passed": passed,
        "warnings": medium + low + info,
        "failed": failed,
    }
