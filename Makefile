.PHONY: playbook edit role

playbook:
	@ansible-playbook -vv -i inventory.ini playbook.yml --vault-password-file ./secret/vault_pass.txt

role:
	@cd roles && ansible-galaxy role init $(NAME) && \
	rm -rf $(NAME)/meta $(NAME)/defaults $(NAME)/files \
	$(NAME)/handlers $(NAME)/templates $(NAME)/tests \
	$(NAME)/vars $(NAME)/README.md

edit:
	@EDITOR=micro ansible-vault edit --vault-password-file ./secret/vault_pass.txt ./secret/secrets.yml
