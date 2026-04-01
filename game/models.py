from django.db import models
from django.contrib.auth.models import User

# Create your models here.
from django.contrib.auth.models import User

class UserProfile(models.Model):
    # This links the profile directly to the built-in Django User
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    
    # Your custom fields
    name = models.CharField(max_length=100)
    age = models.PositiveIntegerField()
    
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('-', 'Prefer not to say'),
    ]
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)

    def __str__(self):
        return self.user.username
    
class GameScore(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    score = models.IntegerField(default=0)
    date_played = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.score}"
    
class GameRoom(models.Model):
    # The user who clicked "Create Room"
    host = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True) 
    total_players = models.IntegerField(default=2)
    created_at = models.DateTimeField(auto_now_add=True)
    is_completed = models.BooleanField(default=False)
    
    # We will fill this in when the last player finishes
    winner_name = models.CharField(max_length=50, blank=True, null=True) 

    def __str__(self):
        return f"Room {self.id} - Host: {self.host}"

class RoomScore(models.Model):
    # Links this score to a specific GameRoom
    room = models.ForeignKey(GameRoom, related_name='scores', on_delete=models.CASCADE)
    player_name = models.CharField(max_length=50) # e.g., "Player 1", "Player 2"
    score = models.IntegerField(default=0)
    is_finished = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.room.id} | {self.player_name}: {self.score}"