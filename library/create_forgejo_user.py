#!/usr/bin/python

# Copyright: (c) 2018, Terry Jones <terry.jones@example.org>
# GNU General Public License v3.0+ (see COPYING or https://www.gnu.org/licenses/gpl-3.0.txt)
from __future__ import (absolute_import, division, print_function)
__metaclass__ = type

from ansible.module_utils.basic import AnsibleModule

def debug(module, val):
    module.exit_json(
        changed=False,
        debug_output=val
    )

#=================================================================

def run_forgejo_command(module, cmd: list):
    rc, stdout, stderr = module.run_command([
        "docker", "exec", "-u", module.params['user'], module.params['container'],
        *cmd
    ])

    result = {
        'rc': rc,
        'stdout': stdout,
        'stderr': stderr
    }

    if rc != 0:
        module.fail_json(msg=f"An error occurred", **result)

    return stdout

#=================================================================

def run_module():
    # define available arguments/parameters a user can pass to the module
    module_args = dict(
        container=dict(type='str', required=False, default="forgejo"),
        user=dict(type='str', required=False, default="git"),
        admin=dict(type='bool', required=False, default=False),
        username=dict(type='str', required=True),
        email=dict(type='str', required=True),
        password=dict(type='str', required=True)
    )

    #This is what we return
    result = dict(
        changed=False
    )

    module = AnsibleModule(
        argument_spec=module_args,
        supports_check_mode=True
    )

    if module.check_mode:
        module.exit_json(**result)

    # manipulate or modify the state as needed (this is going to be the
    # part where your module will do what it needs to do)
    #===================================================================================================
    stdout = run_forgejo_command(module, ["forgejo", "admin", "user", "list"])
    lines = stdout.split("\n")

    for line in lines[1:]:
        if len(line) == 0:
            break
        
        data = line.split()
        name_exists = module.params['username'] == data[1]
        email_exists = module.params['email'] == data[2]

        if name_exists or email_exists:
            result['changed'] = False
            result['msg']=f"There is already an account with this {'name' if name_exists else 'email'}"
            break
            
    if not name_exists and not email_exists:
        #Account does not exist
        #Create it
        stdout = run_forgejo_command(module, [
            "forgejo", "admin", "user", "create",
            "--username", module.params['username'],
            "--email", module.params['email'],
            "--password", module.params['password'],
            "--admin" if module.params['admin'] else None
        ])

        result['changed'] = True 


    # in the event of a successful module execution, you will want to
    # simple AnsibleModule.exit_json(), passing the key/value results
    module.exit_json(**result)


def main():
    run_module()

if __name__ == '__main__':
    main()