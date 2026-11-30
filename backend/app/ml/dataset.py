"""
CyberShield Incident Benchmark Dataset

Target Categories:
1. phishing: Deceptive communications, credential harvesting, lookalike domains, fake login links.
2. financial_fraud: Invoice tampering, unauthorized wire transfers, gift card requests, payroll modification scams.
3. malware: Ransomware, crypto-lockers, trojans, backdoors, keyloggers, malicious script execution.
4. unauthorized_access: Compromised credentials, impossible travel logins, brute-force access, privilege escalation.
5. other: General IT support issues, hardware faults, non-security queries, benign software bugs.

Dataset Design & Limitations:
- Balanced curated corpus representing typical organizational & academic security reports.
- Preprocessing standardizes casing, URLs, and emails.
- Evaluation uses stratified train/validation/test splits to avoid data leakage.
"""

from typing import List, Tuple

BENCHMARK_DATA: List[Tuple[str, str]] = [
    # ─── Phishing ─────────────────────────────────────────────────────────────
    ("Received an email from noreply@portal-verify-mfa.xyz claiming my university password will expire in 2 hours unless I confirm credentials.", "phishing"),
    ("Urgent email from 'IT Support' telling students to update Microsoft 365 credentials at update-login-auth.com.", "phishing"),
    ("Email regarding shared document on Google Drive from unknown sender directing to login.fake-doc-view.net.", "phishing"),
    ("Received SMS notification claiming a campus delivery is pending with link tracking-delivery-auth.info asking for portal login.", "phishing"),
    ("Message from campus president requesting cell phone number and asking to confirm password for faculty directory.", "phishing"),
    ("Email with subject 'Account Termination Notice - Immediate Action Required' leading to spoofed university authentication page.", "phishing"),
    ("Phishing email mimicking student loan disbursement portal asking for student ID and campus login password.", "phishing"),
    ("Fraudulent email claiming my mailbox is 99% full with link to 'upgrade-quota-portal.org' requiring login credentials.", "phishing"),
    ("Student received email from financial aid office asking to verify Social Security Number and login on external website.", "phishing"),
    ("Email from HR department asking employees to review 2026 benefits policy by logging into fake-hr-login.com.", "phishing"),
    ("Received notification that Duo MFA must be re-registered via link duo-security-login-verify.site.", "phishing"),
    ("Spear phishing email targeting CS faculty claiming a paper revision was accepted at spoofed-springer-login.com.", "phishing"),
    ("Incoming email with attached HTML file 'Invoice_Payment_Portal.html' containing credential harvesting form.", "phishing"),
    ("Email asking me to click here to prevent account suspension due to suspicious activity, sender is security@univ-alert-center.tk.", "phishing"),
    ("Message claiming direct deposit information bounced and must be re-entered at mycampus-payroll-auth.net.", "phishing"),
    ("Faculty member clicked email link regarding grant allocation and entered single sign-on credentials on external site.", "phishing"),
    ("Fake Zoom invite email asking attendees to sign in with institutional Google account on zoom-meeting-join.xyz.", "phishing"),
    ("Suspicious email with header mismatch claiming to be campus library overdue notice requiring credentials.", "phishing"),
    ("Received unexpected QR code in an email asking to scan for mobile portal authentication.", "phishing"),
    ("Urgent message claiming Microsoft Authenticator has been disabled and providing an external verification portal link.", "phishing"),

    # ─── Financial Fraud ──────────────────────────────────────────────────────
    ("Vendor sent an email stating their banking routing number has changed and all pending invoices must be paid to new account.", "financial_fraud"),
    ("Email appearing to come from the department dean asking our administrative assistant to purchase $500 Apple gift cards urgently.", "financial_fraud"),
    ("Received an invoice for $4,850 for consulting services that our research lab never ordered or approved.", "financial_fraud"),
    ("Student received wire transfer request claiming tuition fees must be transferred immediately via Western Union or enrollment canceled.", "financial_fraud"),
    ("Received email from payroll coordinator claiming direct deposit details were updated to an unfamiliar routing number in Florida.", "financial_fraud"),
    ("Supplier payment rerouted after receiving fraudulent PDF invoice with modified banking wire instructions.", "financial_fraud"),
    ("Email from CFO requesting immediate emergency wire transfer of $15,000 for overseas conference venue booking.", "financial_fraud"),
    ("Received check by mail for $3,000 with instructions to deposit and send back $2,500 via Zelle as mystery shopper task.", "financial_fraud"),
    ("Phony scholarship award notification demanding a $150 processing fee via cryptocurrency before release of funds.", "financial_fraud"),
    ("Fake tuition reimbursement notification asking for student debit card number and CVV code to process refund.", "financial_fraud"),
    ("Accounts payable received an email from an imposter claiming to be an approved hardware supplier demanding overdue payment.", "financial_fraud"),
    ("Email from department chair asking for cell number to complete urgent purchasing order for gift card vouchers.", "financial_fraud"),
    ("Fraudulent tax filing notification (IRS W-2) sent to faculty requesting banking details to release refund.", "financial_fraud"),
    ("Wire fraud attempt: attacker spoofed university treasurer email requesting wire authorization for construction contractor.", "financial_fraud"),
    ("Billing department received duplicate invoice with altered beneficiary bank account in offshore jurisdiction.", "financial_fraud"),
    ("Student reported receiving employment offer requiring them to cash check and purchase Bitcoin vouchers for lab equipment.", "financial_fraud"),
    ("Impersonation of university chancellor instructing accounting to expedite payment without standard purchase order.", "financial_fraud"),
    ("Bogus legal fee notice demanding wire payment to avoid campus copyright litigation.", "financial_fraud"),
    ("Unauthorized change of student tuition bank details discovered right before financial aid distribution.", "financial_fraud"),
    ("Department credit card statement shows unauthorized recurring charges from unfamiliar foreign merchant.", "financial_fraud"),

    # ─── Malware ──────────────────────────────────────────────────────────────
    ("Workstation in Room 302 has all files renamed with .crypt_locked extension and README_DECRYPT.txt on desktop.", "malware"),
    ("Computer fan running at 100% and Antivirus quarantined Trojan:Win32/Wacatac.B!ml in Downloads folder.", "malware"),
    ("Student downloaded syllabus.pdf.exe from class forum; computer screen is now flashing ransom payment demand.", "malware"),
    ("Ransomware note appeared on department file share claiming 500GB of student records have been encrypted.", "malware"),
    ("Antivirus alert: malicious PowerShell script execution detected attempting to disable Windows Defender.", "malware"),
    ("Lab computer is connecting to known malicious Command and Control IP address every 30 seconds.", "malware"),
    ("Suspicious USB flash drive found in computer lab executed autorun script when plugged into teaching workstation.", "malware"),
    ("Endpoint telemetry detected Mimikatz credential dumper executed from temporary user profile folder.", "malware"),
    ("Browser keeps redirecting search queries to advertising malware and new unauthorized browser extensions appeared.", "malware"),
    ("Workstation CPU usage spiked to 100% due to unauthorized Monero cryptominer xmrig.exe running in background.", "malware"),
    ("Ransomware payload detected deleting volume shadow copies using vssadmin.exe command.", "malware"),
    ("User reported file server shared folders are rapidly being renamed to .encrypt2026 with ransom instructions.", "malware"),
    ("Malicious macro in attached Excel spreadsheet enabled external payload download upon document opening.", "malware"),
    ("Keylogger software detected logging keystrokes on public terminal in campus library.", "malware"),
    ("System crashed with Blue Screen of Death after executing unknown binary downloaded from torrent site.", "malware"),
    ("EDR alerted on process injection: rundll32.exe injected with malicious shellcode.", "malware"),
    ("Antivirus detected Cobalt Strike beacon attempting lateral movement across department subnet.", "malware"),
    ("Files in faculty documents folder were encrypted with .lockbit extension demanding cryptocurrency payment.", "malware"),
    ("Rootkit detected modifying operating system kernel drivers on Linux research server.", "malware"),
    ("Suspicious python script continuously scanning internal subnet IP addresses and ports from student laptop.", "malware"),

    # ─── Unauthorized Access ──────────────────────────────────────────────────
    ("Security logs recorded successful login from Bucharest, Romania while user was attending lecture on campus in California.", "unauthorized_access"),
    ("Azure AD flagged impossible travel alert: simultaneous logins from New York and Tokyo within 10 minutes.", "unauthorized_access"),
    ("Multiple failed password attempts followed by successful login from residential VPN exit node.", "unauthorized_access"),
    ("Unauthorized user logged into research database server using former graduate student account credentials.", "unauthorized_access"),
    ("Discovery of new global administrator account provisioned in campus tenant without change request approval.", "unauthorized_access"),
    ("Faculty member received 50 Duo MFA push notifications at 2:00 AM suggesting MFA fatigue attack.", "unauthorized_access"),
    ("Brute force attack on SSH service of research cluster with over 10,000 login attempts from distributed IPs.", "unauthorized_access"),
    ("User reported unexpected email forwarding rule created in Outlook sending all incoming messages to external Gmail.", "unauthorized_access"),
    ("Session hijacking detected: session cookie from faculty portal used simultaneously from two distinct IP subnets.", "unauthorized_access"),
    ("Unauthorized API token created with full read/write permissions to student records repository.", "unauthorized_access"),
    ("Login recorded from known Tor exit node accessing administrative grading application.", "unauthorized_access"),
    ("Privilege escalation: standard student account added to Domain Administrators security group.", "unauthorized_access"),
    ("Unrecognized device 'Android 14 - Unknown' registered to user Duo multi-factor authentication profile.", "unauthorized_access"),
    ("Department git repository accessed from foreign IP address cloning confidential exam source code.", "unauthorized_access"),
    ("Audit log reveals unauthorized download of entire departmental personnel database at 3:00 AM.", "unauthorized_access"),
    ("Compromised service account utilized to query Active Directory domain controllers for all user hashes.", "unauthorized_access"),
    ("Unauthorized access to physical server room recorded outside authorized building access hours.", "unauthorized_access"),
    ("Staff member noticed their email account was actively sending out spam from an active webmail session in Nigeria.", "unauthorized_access"),
    ("Anomalous OAuth consent grant authorized third-party cloud application full access to student OneDrive files.", "unauthorized_access"),
    ("Password reset triggered for department head without their knowledge or request.", "unauthorized_access"),

    # ─── Other / Benign IT / Ambiguous ────────────────────────────────────────
    ("My office printer is showing an offline status and will not print double-sided documents.", "other"),
    ("Forgot my campus Wi-Fi password after updating my phone operating system.", "other"),
    ("Need assistance installing MATLAB license on my research laptop for upcoming semester.", "other"),
    ("Projector in lecture hall Room 101 has a flickering HDMI connection and no audio output.", "other"),
    ("Can someone help me set up dual monitor display on my desktop computer in office 405?", "other"),
    ("Mouse cursor is freezing periodically when opening large PDF textbooks.", "other"),
    ("Requesting access to department shared network folder for new teaching assistant orientation.", "other"),
    ("Campus Wi-Fi eduroam is running very slowly in the student union basement.", "other"),
    ("Web browser cache is full and website styling looks broken on university homepage.", "other"),
    ("Need replacement battery for departmental laptop charger.", "other"),
    ("Word document crashed and didn't save my last two paragraphs, how do I recover auto-save?", "other"),
    ("Cannot connect bluetooth headphones to lab workstation.", "other"),
    ("How do I request software license for Adobe Creative Cloud for graphic design course?", "other"),
    ("Printer in library third floor is out of paper and showing error code 22.", "other"),
    ("Need assistance configuring email signature with department logo in Outlook desktop app.", "other"),
    ("My keyboard spacebar is sticking when typing quickly.", "other"),
    ("Unable to open SPSS file created on an older version of statistical software.", "other"),
    ("Requesting VPN software setup guide for connecting from home on MacBook.", "other"),
    ("Zoom audio is echoing when using built-in laptop microphone during group call.", "other"),
    ("Question about scheduled maintenance window for campus learning management system.", "other"),
    ("Short note: testing system functionality.", "other"),
    ("Help", "other"),
]
