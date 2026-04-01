from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from .models import UserProfile

class CustomSignUpForm(UserCreationForm):
    # 1. Define the extra fields we want to show on the webpage
    name = forms.CharField(max_length=100, required=True)
    age = forms.IntegerField(required=True)
    
    GENDER_CHOICES = [
        ('', 'Select Gender'),
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('-', 'Prefer not to say'),
    ]
    gender = forms.ChoiceField(choices=GENDER_CHOICES, required=True)

    class Meta(UserCreationForm.Meta):
        model = User
        fields = UserCreationForm.Meta.fields # Keeps the default username/password fields

    # 2. Tell Django how to save BOTH the User and the Profile at the same time
    def save(self, commit=True):
        user = super().save(commit=False)
        if commit:
            user.save() # Saves the Username and Password to the database
            
            # Creates the linked Profile with the extra details
            UserProfile.objects.create(
                user=user,
                name=self.cleaned_data['name'],
                age=self.cleaned_data['age'],
                gender=self.cleaned_data['gender']
            )
        return user