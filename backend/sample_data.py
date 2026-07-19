SAMPLE_SSHD_CONFIG = """# Sample SSH Configuration (INSECURE - for demo purposes)
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PermitEmptyPasswords no
X11Forwarding yes
MaxAuthTries 10
Protocol 2
# AllowUsers not set
ChallengeResponseAuthentication no
UsePAM yes
"""

SAMPLE_PASSWD = """root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
bin:x:2:2:bin:/bin:/usr/sbin/nologin
sys:x:3:3:sys:/dev:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
admin:x:1000:1000:Admin User:/home/admin:/bin/bash
"""

SAMPLE_SUDOERS = """# Sample Sudoers file (INSECURE - for demo purposes)
root ALL=(ALL:ALL) ALL
admin ALL=(ALL:ALL) ALL
deploy ALL=(ALL) NOPASSWD: ALL
"""

SAMPLE_SYSCTL = """# Sample sysctl.conf (INSECURE - for demo purposes)
net.ipv4.ip_forward = 1
kernel.randomize_va_space = 0
fs.suid_dumpable = 1
net.ipv4.tcp_syncookies = 0
"""

SAMPLE_FSTAB = """# /etc/fstab (INSECURE - for demo purposes)
/dev/sda1 / ext4 defaults 0 1
/dev/sda2 /tmp ext4 defaults 0 2
/dev/sda3 /home ext4 defaults 0 2
tmpfs /dev/shm tmpfs defaults 0 0
"""

SAMPLE_LOGIN_DEFS = """# /etc/login.defs (INSECURE - for demo purposes)
PASS_MAX_DAYS   99999
PASS_MIN_DAYS   0
PASS_MIN_LEN    5
ENCRYPT_METHOD  DES
UMASK           022
"""

SAMPLE_UFW = """Status: inactive
"""

SAMPLE_AUDITD = """#
# Sample auditd.conf (INSECURE - for demo purposes)
#
log_file = /var/log/audit/audit.log
write_logs = yes
priority_boost = 4
max_log_file = 50
num_logs = 5
enabled = 0
"""

SAMPLE_CONFIGS = {
    "sshd_config": SAMPLE_SSHD_CONFIG,
    "passwd": SAMPLE_PASSWD,
    "sudoers": SAMPLE_SUDOERS,
    "sysctl.conf": SAMPLE_SYSCTL,
    "fstab": SAMPLE_FSTAB,
    "login.defs": SAMPLE_LOGIN_DEFS,
    "ufw_status.txt": SAMPLE_UFW,
    "auditd.conf": SAMPLE_AUDITD,
}
